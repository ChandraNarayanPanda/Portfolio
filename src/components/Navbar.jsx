import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Menu, X } from "lucide-react";
import { navLinks } from "../data/content";
import useScrollLock from "../useScrollLock";

const ease = [0.22, 1, 0.36, 1];

export default function Navbar() {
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
      <header
        className={`fixed inset-x-0 top-0 z-50 flex h-[calc(4rem+env(safe-area-inset-top,0px))] items-center justify-between px-edge pt-[env(safe-area-inset-top,0px)] transition-[background-color,box-shadow] duration-300 ${
          scrolled || open
            ? "bg-surface/90 shadow-[0_8px_24px_var(--neu-dark)] backdrop-blur-md"
            : "bg-surface/70 backdrop-blur md:bg-transparent md:backdrop-blur-none"
        }`}
      >
        <a
          href="#home"
          onClick={() => setOpen(false)}
          className="tap-text relative z-50 -my-3 py-3 font-display text-lg font-extrabold tracking-[-0.01em]"
        >
          Chandra Panda
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {navLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              aria-current={active === l.href ? "true" : undefined}
              className={`tap inline-flex items-center rounded-full px-3 py-2 text-sm transition-[color,box-shadow] duration-200 xl:px-4 ${
                active === l.href ? "neu-in text-white" : "text-white/70 hover:text-white"
              }`}
            >
              {l.label}
            </a>
          ))}
        </nav>

        <button
          ref={toggleRef}
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
          className="btn-icon relative z-50 !size-11 lg:hidden"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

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
            className="fixed inset-0 z-40 flex flex-col overflow-y-auto overscroll-contain bg-surface px-[max(6vw,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))] pb-[max(2.5rem,env(safe-area-inset-bottom,0px))] pt-[calc(6rem+env(safe-area-inset-top,0px))] backdrop-blur-md lg:hidden short:pb-6 short:pt-20"
          >
            {/* auto margins centre the list but, unlike justify-center, let it
                scroll from the top when it is taller than the screen */}
            <ul className="mt-auto short:grid short:grid-cols-2 short:gap-x-8">
              {navLinks.map((l, i) => (
                <motion.li
                  key={l.href}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease, delay: 0.03 + i * 0.03 }}
                >
                  <a
                    href={l.href}
                    onClick={() => setOpen(false)}
                    aria-current={active === l.href ? "true" : undefined}
                    className={`block py-2 font-display text-[2.25rem] font-extrabold leading-tight tracking-[-0.02em] sm:text-5xl short:py-1 short:text-2xl ${
                      active === l.href ? "text-white" : "text-white/55"
                    }`}
                  >
                    {l.label}
                  </a>
                </motion.li>
              ))}
            </ul>

            <motion.a
              href="/resume.pdf"
              download="Chandra-Narayan-Panda-Resume.pdf"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease, delay: 0.25 }}
              className="btn btn-primary mb-auto mt-8 w-fit shrink-0 short:mt-4"
            >
              <Download size={14} /> Resume
            </motion.a>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}