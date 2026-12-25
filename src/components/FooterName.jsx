import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

const NAME = "Chandra Narayan Panda";
const WORDS = NAME.toUpperCase().split(" ");

/* one line on wide screens, one word per line on phones */
function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 48rem)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 48rem)");
    const on = (e) => setWide(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

/* The full name, each line sized to fill the width exactly. The letters
   rise in one after another when the footer comes into view, a soft light
   sweeps across once, and on a computer each letter lifts under the mouse. */
export default function FooterName() {
  const wrapRef = useRef(null);
  const lineRefs = useRef([]);
  const reduce = useReducedMotion();
  const wide = useWide();
  const seen = useInView(wrapRef, { once: true, amount: 0.4 });
  const lines = wide ? [WORDS.join(" ")] : WORDS;

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const fit = () => {
      const width = wrap.clientWidth;
      lineRefs.current.forEach((el) => {
        if (!el) return;
        /* two passes: letter widths do not scale perfectly evenly */
        let size = 100;
        for (let pass = 0; pass < 2; pass++) {
          el.style.fontSize = `${size}px`;
          const natural = el.scrollWidth;
          if (!natural) return;
          size = (size * width) / natural;
        }
        el.style.fontSize = `${Math.floor(size * 2) / 2 - 0.5}px`;
      });
    };
    fit();
    document.fonts?.ready.then(fit);
    /* refit only when the width changes, and on the next frame, so resizing
       the text (which changes the height) never re-triggers the observer */
    let lastWidth = wrap.clientWidth;
    let raf = 0;
    const ro = new ResizeObserver(() => {
      if (wrap.clientWidth === lastWidth) return;
      lastWidth = wrap.clientWidth;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fit);
    });
    ro.observe(wrap);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [wide]);

  let index = 0;

  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={NAME}
      className="relative mt-14 select-none md:mt-20"
    >
      {lines.map((line, li) => (
        <div
          key={line}
          ref={(el) => (lineRefs.current[li] = el)}
          aria-hidden
          className="w-max overflow-hidden whitespace-nowrap pb-[0.06em] pt-[0.1em] font-display font-black leading-[0.9]"
        >
          {[...line].map((ch, ci) => {
            const i = index++;
            if (ch === " ") return <span key={ci}>&nbsp;</span>;
            return (
              <motion.span
                key={ci}
                className={`silver-text inline-block ${seen && !reduce ? "letter-shine" : ""}`}
                style={{ animationDelay: `${0.9 + i * 0.045}s` }}
                initial={reduce ? false : { y: "110%", rotate: 6 }}
                animate={seen || reduce ? { y: 0, rotate: 0 } : undefined}
                whileHover={reduce ? undefined : { y: "-10%", transition: { duration: 0.25 } }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: i * 0.035 }}
              >
                {ch}
              </motion.span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
