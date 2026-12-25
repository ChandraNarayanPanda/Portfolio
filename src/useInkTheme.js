import { useEffect } from "react";
import { flushSync } from "react-dom";

const META = { dark: "#0f1f17", light: "#e6e9dc" };

/* after the photo has risen in */
const START_MS = 1900;
/* how long the cream theme stays before bleeding back: 2 seconds */
const HOLD_MS = 2000;

function setTheme(theme) {
  if (theme === "light") document.documentElement.dataset.theme = "light";
  else delete document.documentElement.dataset.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", META[theme]);
}

function bleed(theme) {
  const t = document.startViewTransition(() => flushSync(() => setTheme(theme)));
  /* a browser may skip a transition (tab hidden, another one running): that
     rejects these promises, which is fine, so they must never go unhandled */
  t.ready.catch(() => {});
  t.updateCallbackDone.catch(() => {});
  return t.finished.catch(() => {});
}

/* Once per visit, when the hero is ready: the cream theme bleeds in like ink
   over the dark one, stays for a moment, then bleeds back (styles in
   index.css). Skipped for visitors who prefer less motion, in browsers
   without view transitions, and if the visitor has already scrolled away. */
export default function useInkTheme(ready) {
  /* load the ink painter early; only use it once it is ready */
  useEffect(() => {
    /* Safari reports CSS.paintWorklet and paint() support, then errors when
       it paints, so the painter is used only in Chromium browsers (the ones
       with navigator.userAgentData); Safari keeps the round ink blobs */
    if (!("paintWorklet" in CSS) || !("userAgentData" in navigator)) return;
    CSS.paintWorklet
      .addModule("/ink-worklet.js")
      .then(() => document.documentElement.classList.add("ink-paint"))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!document.startViewTransition) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    const timers = [];
    const atTop = () => window.scrollY < window.innerHeight * 0.4 && !document.hidden;

    timers.push(
      setTimeout(async () => {
        if (cancelled || !atTop()) return;
        try {
          await bleed("light");
        } catch {
          /* a transition can be skipped by the browser; the theme still changed */
        }
        timers.push(
          setTimeout(() => {
            if (cancelled) return;
            /* if the visitor has scrolled on, switch back without the show */
            if (atTop()) bleed("dark").catch(() => setTheme("dark"));
            else setTheme("dark");
          }, HOLD_MS)
        );
      }, START_MS)
    );

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      setTheme("dark");
    };
  }, [ready]);
}
