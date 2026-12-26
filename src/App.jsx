import Experience from "./components/Experience";
import Certificates from "./components/Certificates";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig } from "framer-motion";
import Preloader from "./components/Preloader";
import CustomCursor from "./components/CustomCursor";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Intro from "./components/Intro";
import Marquee from "./components/Marquee";
import Services from "./components/Services";
import Projects from "./components/Projects";
import Play from "./components/Play";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import useScrollLock from "./useScrollLock";
import WindLeaves from "./components/WindLeaves";

export default function App() {
  const [loading, setLoading] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const finishLoading = useCallback(() => setLoading(false), []);

  useScrollLock(loading);

  /* Opening or reloading /#experience: the browser looks for the section
     before React has drawn it, so go there once the page is ready. */
  useEffect(() => {
    if (loading) return;
    const id = window.location.hash.slice(1);
    const target = id && document.getElementById(id);
    if (!target) return;

    let stopped = false;
    const go = () => {
      if (!stopped) target.scrollIntoView({ behavior: "instant", block: "start" });
    };
    const stop = () => {
      stopped = true;
    };

    go();
    /* late fonts and scroll restoration can still move the page a little,
       so hold the position until the layout settles or the visitor acts */
    const ro = new ResizeObserver(go);
    ro.observe(document.body);
    const settled = setTimeout(stop, 3000);
    if (document.readyState !== "complete") {
      window.addEventListener("load", go, { once: true });
    }

    const inputs = ["wheel", "touchstart", "pointerdown", "keydown", "hashchange"];
    inputs.forEach((n) => window.addEventListener(n, stop, { passive: true, once: true }));
    return () => {
      stop();
      ro.disconnect();
      clearTimeout(settled);
      window.removeEventListener("load", go);
      inputs.forEach((n) => window.removeEventListener(n, stop));
    };
  }, [loading]);

  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-lime focus:px-5 focus:py-3 focus:text-sm focus:font-medium focus:text-black"
      >
        Skip to content
      </a>
      <AnimatePresence>
        {loading && <Preloader key="preloader" onDone={finishLoading} />}
      </AnimatePresence>
      <Navbar ready={!loading} />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero ready={!loading} />
        <Intro />
        <Marquee />
        <Services />
        <Projects />
        <Play />
        <Experience />
        <Certificates />
        <Contact />
      </main>
      <Footer />
      {/* leaves drifting over the rest of the page (the hero has its own; the About portal and the game stay clear) */}
      <WindLeaves page active={!loading} hideOver={["#home", "#about-portal", "#play [role=group]"]} />
      <CustomCursor />
    </MotionConfig>
  );
}