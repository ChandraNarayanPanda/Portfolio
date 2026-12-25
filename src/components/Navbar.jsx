import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Menu, X } from "lucide-react";
import { navLinks } from "../data/content";
import useScrollLock from "../useScrollLock";
import ThemeToggle from "./ThemeToggle";

const ease = [0.22, 1, 0.36, 1];

export default function Navbar({ ready }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("#home");
  const toggleRef = useRef(null);

  /* blurred background once you leave the top */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* highlight the section that is on screen */
  useEffect(() => {
    const els = navLinks
      .map((l) => document.querySelector(l.href))
      .filter(Boolean);
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(`#${e.target.id}`);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  /* mobile menu: Esc closes it, and the page behind it cannot be scrolled
     or tabbed into */
  useScrollLock(open);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    /* rotating or resizing to the desktop layout hides the menu, so close it */
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onDesktop = (e) => e.matches && setOpen(false);
    const behind = document.querySelectorAll("main, footer");

    window.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onDesktop);
    behind.forEach((el) => (el.inert = true));
    return () => {
      window.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onDesktop);
      behind.forEach((el) => (el.inert = false));
    };
  }, [open]);

  return (
    <>
      <motion.header
        initial={{ opacity: 0 }}
        animate={{ opacity: ready ? 1 : 0 }}
        transition={{ duration: 0.8, delay: 0.8 }}
        className={`fixed inset-x-0 top-0 z-50 flex items-center justify-between px-edge pb-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] transition-colors duration-300 md:pb-5 md:pt-[calc(1.25rem+env(safe-area-inset-top,0px))] ${
          scrolled || open
            ? "border-b border-white/5 bg-black/70 backdrop-blur-md"
            : "bg-black/60 backdrop-blur md:bg-transparent md:backdrop-blur-none"
        }`}
      >
        <a
          href="#home"
          onClick={() => setOpen(false)}
          className="tap-text relative z-50 -my-3 py-3 font-display text-sm font-black tracking-[0.2em]"
        >
          CHANDRA
        </a>

        <nav aria-label="Primary" className="hidden gap-6 lg:flex xl:gap-8">
          {navLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              aria-current={active === l.href ? "true" : undefined}
              className={`-my-3.5 py-3.5 text-[11px] font-medium uppercase tracking-wider transition hover:text-lime ${
                active === l.href ? "text-lime" : "text-white/85"
              }`}
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="relative z-50 flex items-center gap-1 lg:ml-6">
        <ThemeToggle />
        <button
          ref={toggleRef}
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
          className="relative z-50 grid size-11 place-items-center lg:hidden"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        </div>
      </motion.header>

      {/* full-screen mobile menu (outside the header so it can cover the page) */}
      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            aria-label="Mobile"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-40 flex flex-col overflow-y-auto overscroll-contain bg-black/95 px-[max(6vw,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))] pb-[max(2.5rem,env(safe-area-inset-bottom,0px))] pt-[calc(6rem+env(safe-area-inset-top,0px))] backdrop-blur-md lg:hidden short:pb-6 short:pt-20"
          >
            {/* auto margins centre the list but, unlike justify-center, let it
                scroll from the top when it is taller than the screen */}
            <ul className="mt-auto short:grid short:grid-cols-2 short:gap-x-8">
              {navLinks.map((l, i) => (
                <motion.li
                  key={l.href}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease, delay: 0.05 + i * 0.05 }}
                >
                  <a
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="flex items-baseline gap-4 py-2.5 short:py-2"
                  >
                    <span className="text-xs tabular-nums text-lime">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={`font-display text-[8vw] font-black uppercase leading-tight sm:text-5xl short:text-2xl ${
                        active === l.href ? "text-lime" : "silver-text"
                      }`}
                    >
                      {l.label}
                    </span>
                  </a>
                </motion.li>
              ))}
            </ul>

            <motion.a
              href="/resume.pdf"
              download="Chandra-Narayan-Panda-Resume.pdf"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease, delay: 0.45 }}
              className="mb-auto mt-8 inline-flex w-fit shrink-0 items-center gap-2 short:mt-4 rounded-full bg-lime px-6 py-3 text-sm font-medium text-black"
            >
              <Download size={14} /> Resume
            </motion.a>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}