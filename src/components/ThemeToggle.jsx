import { useState } from "react";
import { flushSync } from "react-dom";
import { useReducedMotion } from "framer-motion";
import { Moon, Sun } from "lucide-react";

const META = { dark: "#0f1f17", light: "#e6e9dc" };

function current() {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

/* Dark / cream theme switch. Where the browser supports view transitions, a
   brush stroke paints the new theme across the whole page (styles in
   index.css); elsewhere, and for visitors who prefer less motion, it switches
   at once. The choice is remembered. */
export default function ThemeToggle({ className = "" }) {
  const [theme, setTheme] = useState(current);
  const reduce = useReducedMotion();
  const next = theme === "dark" ? "light" : "dark";

  const apply = () => {
    document.documentElement.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", META[next]);
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* private mode: the theme just lasts for this visit */
    }
    setTheme(next);
  };

  const toggle = () => {
    if (reduce || !document.startViewTransition) {
      apply();
      return;
    }
    document.startViewTransition(() => flushSync(apply));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={next === "light" ? "Switch to light theme" : "Switch to dark theme"}
      className={`grid size-11 place-items-center rounded-full border border-white/20 text-white/85 transition-colors hover:bg-lime hover:text-black ${className}`}
    >
      {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
