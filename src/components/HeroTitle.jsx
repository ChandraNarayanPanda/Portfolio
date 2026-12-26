import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const ease = [0.22, 1, 0.36, 1];
const WORD = "PORTFOLIO".split("");

/* ---------- the code field: drifting characters in the palette's greens ---------- */

const CHARS = "01{}<>/=;:#$*+-[]()ABCDEFxyz";

export function CodeField({ ready }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const pick = () => CHARS[(Math.random() * CHARS.length) | 0];
    let W = 0;
    let H = 0;
    let cell = 14;
    let cols = 0;
    let rows = 0;
    let base = new Float32Array(0);
    let alpha = new Float32Array(0);
    let glyph = [];
    const hot = new Set();
    const pointer = { x: -1e4, y: -1e4 };
    let timer = 0;
    let shown = true;
    let sizeRaf = 0;

    const drawCell = (i) => {
      const x = (i % cols) * cell;
      const y = ((i / cols) | 0) * cell;
      ctx.clearRect(x, y, cell, cell);
      const a = alpha[i];
      /* brighter cells turn from sage to near-white, like a glow */
      ctx.fillStyle = a > 0.5 ? `rgba(226,232,214,${a})` : `rgba(150,184,140,${a})`;
      ctx.fillText(glyph[i], x + cell / 2, y + cell / 2 + 1);
    };

    const setup = () => {
      const r = canvas.getBoundingClientRect();
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = W < 768 ? 12 : 15;
      cols = Math.ceil(W / cell);
      rows = Math.ceil(H / cell);
      const n = cols * rows;
      base = new Float32Array(n);
      alpha = new Float32Array(n);
      glyph = new Array(n);
      ctx.font = `${Math.round(cell * 0.72)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < n; i++) {
        /* some cells stay empty, so the field reads as text, not texture */
        base[i] = Math.random() < 0.22 ? 0 : 0.1 + Math.random() * 0.34;
        alpha[i] = base[i];
        glyph[i] = pick();
        drawCell(i);
      }
      hot.clear();
    };

    const tick = () => {
      const n = cols * rows;
      /* a few characters change every tick */
      const changes = Math.max(4, (n * 0.012) | 0);
      for (let k = 0; k < changes; k++) {
        const i = (Math.random() * n) | 0;
        glyph[i] = pick();
        if (!hot.has(i)) drawCell(i);
      }
      /* the cells near the pointer light up, then cool down */
      if (pointer.x > -1e3) {
        const R = cell * 6;
        const c0 = Math.max(0, ((pointer.x - R) / cell) | 0);
        const c1 = Math.min(cols - 1, ((pointer.x + R) / cell) | 0);
        const r0 = Math.max(0, ((pointer.y - R) / cell) | 0);
        const r1 = Math.min(rows - 1, ((pointer.y + R) / cell) | 0);
        for (let r = r0; r <= r1; r++) {
          for (let c = c0; c <= c1; c++) {
            const d = Math.hypot(c * cell + cell / 2 - pointer.x, r * cell + cell / 2 - pointer.y);
            if (d > R) continue;
            const i = r * cols + c;
            const boost = 0.95 * (1 - d / R);
            if (boost > alpha[i]) {
              alpha[i] = boost;
              if (Math.random() < 0.3) glyph[i] = pick();
              hot.add(i);
            }
          }
        }
      }
      for (const i of hot) {
        alpha[i] = Math.max(base[i], alpha[i] * 0.9);
        drawCell(i);
        if (alpha[i] - base[i] < 0.01) hot.delete(i);
      }
    };

    setup();
    if (reduce) return undefined;

    const start = () => {
      if (!timer && shown && !document.hidden) timer = setInterval(tick, 70);
    };
    const stop = () => {
      clearInterval(timer);
      timer = 0;
    };
    const io = new IntersectionObserver(([e]) => {
      shown = e.isIntersecting;
      if (shown) start();
      else stop();
    });
    io.observe(canvas);
    const onVis = () => (document.hidden ? stop() : start());
    const host = canvas.closest("section") || window;
    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    };
    const onLeave = () => {
      pointer.x = -1e4;
      pointer.y = -1e4;
    };
    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVis);
    let lastW = W;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(sizeRaf);
      sizeRaf = requestAnimationFrame(() => {
        if (Math.abs(canvas.getBoundingClientRect().width - lastW) < 2) return;
        setup();
        lastW = W;
      });
    });
    ro.observe(canvas);
    start();
    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(sizeRaf);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [reduce]);

  return (
    <motion.canvas
      ref={ref}
      aria-hidden
      initial={{ opacity: 0 }}
      animate={ready ? { opacity: 1 } : {}}
      transition={{ duration: 1.6, delay: 0.2 }}
      className="code-field pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

/* ---------- the title: letters drawn as outlines, then filled; one selected at a time ---------- */

const TITLE_CSS = `
.code-field {
  -webkit-mask-image: radial-gradient(ellipse 85% 65% at 50% 40%, #000 30%, transparent 82%);
  mask-image: radial-gradient(ellipse 85% 65% at 50% 40%, #000 30%, transparent 82%);
}
:root[data-theme="light"] .code-field { opacity: 0.45 !important; filter: brightness(0.35); }

.ht-l { position: relative; display: inline-block; }
.ht-fill { display: inline-block; transition: opacity .45s cubic-bezier(.22,1,.36,1); }
.ht-line, .ht-box { position: absolute; inset: 0; pointer-events: none; }
.ht-line {
  color: transparent;
  -webkit-text-stroke: max(1px, .011em) #c7cbb8;
  /* break the outline into dashes */
  -webkit-mask-image: repeating-linear-gradient(135deg, #000 0 .045em, transparent .045em .08em);
  mask-image: repeating-linear-gradient(135deg, #000 0 .045em, transparent .045em .08em);
  opacity: 0;
  transition: opacity .45s cubic-bezier(.22,1,.36,1);
}
.ht-box {
  inset: .1em -.03em .04em;
  border: 1px solid rgba(199,203,184,.85);
  opacity: 0;
  transform: scale(1.08);
  transition: opacity .3s, transform .45s cubic-bezier(.22,1,.36,1);
}
.ht-box i {
  position: absolute; width: 7px; height: 7px;
  background: #0f1f17; border: 1px solid #c7cbb8;
}
.ht-box i:nth-child(1) { left: -4px; top: -4px; }
.ht-box i:nth-child(2) { right: -4px; top: -4px; }
.ht-box i:nth-child(3) { left: -4px; bottom: -4px; }
.ht-box i:nth-child(4) { right: -4px; bottom: -4px; }
.ht-size {
  position: absolute; left: -1px; top: -20px;
  font: 500 10px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  letter-spacing: .04em; white-space: nowrap;
  color: #0f1f17; background: #c7cbb8; padding: 3px 5px; border-radius: 2px;
  -webkit-text-fill-color: #0f1f17;
}
.ht-l[data-s="line"] .ht-fill { opacity: 0; }
.ht-l[data-s="line"] .ht-line { opacity: 1; }
.ht-l[data-s="sel"] .ht-fill { opacity: .1; }
.ht-l[data-s="sel"] .ht-line { opacity: 1; }
.ht-l[data-s="sel"] .ht-box { opacity: 1; transform: none; }

/* type-design guide lines, shown while the letters are drawn */
.ht-guide {
  position: absolute; left: -4vw; right: -4vw; height: 0;
  border-top: 1px dashed rgba(199,203,184,.45);
  transform-origin: left; pointer-events: none; z-index: 2;
}
.ht-guide span {
  position: absolute; left: 4.5vw; top: 4px; z-index: 3; padding: 2px 4px; border-radius: 2px; background: rgba(15,31,23,.85);
  font: 500 10px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  letter-spacing: .08em; color: #c7cbb8; -webkit-text-fill-color: #c7cbb8; text-transform: lowercase;
}

:root[data-theme="light"] .ht-line { -webkit-text-stroke-color: #1e3a2e; }
:root[data-theme="light"] .ht-box { border-color: rgba(15,31,23,.8); }
:root[data-theme="light"] .ht-box i { background: #eef0e7; border-color: #0f1f17; }
:root[data-theme="light"] .ht-size { background: #0f1f17; color: #eef0e7; -webkit-text-fill-color: #eef0e7; }
:root[data-theme="light"] .ht-guide { border-color: rgba(15,31,23,.4); }
:root[data-theme="light"] .ht-guide span { color: #1e3a2e; -webkit-text-fill-color: #1e3a2e; background: rgba(238,240,231,.85); }
@media (max-width: 47.99rem) { .ht-guide span { display: none; } }
@media (prefers-reduced-motion: reduce) {
  .ht-fill, .ht-line, .ht-box { transition: none; }
}
`;

const GUIDES = [
  { top: "0.16em", label: "cap height" },
  { top: "0.5em", label: "x-height" },
  { top: "0.88em", label: "baseline" },
];

export default function HeroTitle({ ready }) {
  const reduce = useReducedMotion();
  /* the intro: every letter starts as an outline */
  const [drawn, setDrawn] = useState(() => (reduce ? WORD.length : 0));
  const [guides, setGuides] = useState(false);
  const [auto, setAuto] = useState(-1);
  const [hover, setHover] = useState(-1);
  const letters = useRef([]);
  const sizeRefs = useRef([]);
  const titleRef = useRef(null);

  /* 1. draw: guides sweep across, then the letters fill one by one */
  useEffect(() => {
    if (!ready || reduce) return undefined;
    const timers = [setTimeout(() => setGuides(true), 150)];
    WORD.forEach((_, i) => timers.push(setTimeout(() => setDrawn(i + 1), 900 + i * 110)));
    timers.push(setTimeout(() => setGuides(false), 900 + WORD.length * 110 + 500));
    return () => timers.forEach(clearTimeout);
  }, [ready, reduce]);

  /* 2. after that, the selection hops from letter to letter by itself */
  const intro = drawn < WORD.length;
  useEffect(() => {
    if (!ready || reduce || intro) return undefined;
    let last = -1;
    let shown = true;
    let off = 0;
    const io = new IntersectionObserver(([e]) => (shown = e.isIntersecting));
    if (titleRef.current) io.observe(titleRef.current);
    const step = () => {
      if (!shown || document.hidden) return;
      let next = (Math.random() * WORD.length) | 0;
      if (next === last) next = (next + 3) % WORD.length;
      last = next;
      setAuto(next);
      clearTimeout(off);
      off = setTimeout(() => setAuto(-1), 1300);
    };
    const t0 = setTimeout(step, 700);
    const iv = setInterval(step, 1900);
    return () => {
      io.disconnect();
      clearTimeout(t0);
      clearTimeout(off);
      clearInterval(iv);
    };
  }, [ready, reduce, intro]);

  const selected = hover >= 0 ? hover : auto;

  /* the size label shows the letter's real size on screen */
  useEffect(() => {
    if (selected < 0) return;
    const el = letters.current[selected];
    const label = sizeRefs.current[selected];
    if (!el || !label) return;
    const r = el.getBoundingClientRect();
    label.textContent = `${Math.round(r.width)} × ${Math.round(r.height)}`;
  }, [selected]);

  const state = (i) => {
    if (i >= drawn) return "line";
    if (i === selected) return "sel";
    return "solid";
  };

  return (
    <>
      <style>{TITLE_CSS}</style>
      <motion.h1
        ref={titleRef}
        initial={{ opacity: 0, y: 40 }}
        animate={ready ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 1, ease, delay: 0.1 }}
        className="relative z-10 select-none text-center font-display text-[15.5vw] font-black leading-none tracking-tight"
        onPointerLeave={() => setHover(-1)}
      >
        <span className="sr-only">
          Chandra Narayan Panda, Aspiring Web Developer and AI/ML Enthusiast, Portfolio
        </span>
        {GUIDES.map((g, k) => (
          <motion.span
            key={g.label}
            aria-hidden
            className="ht-guide"
            style={{ top: g.top }}
            initial={{ scaleX: 0, opacity: 0 }}
            animate={guides ? { scaleX: 1, opacity: 1 } : { opacity: 0 }}
            transition={{ duration: guides ? 0.8 : 0.5, delay: guides ? k * 0.12 : 0, ease }}
          >
            <span>{g.label}</span>
          </motion.span>
        ))}
        {WORD.map((ch, i) => (
          <span
            key={i}
            ref={(el) => (letters.current[i] = el)}
            aria-hidden
            data-s={state(i)}
            data-cursor="select"
            className="ht-l"
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse" && !intro) setHover(i);
            }}
          >
            <span className="ht-fill silver-text">{ch}</span>
            <span className="ht-line">{ch}</span>
            <span className="ht-box">
              <i />
              <i />
              <i />
              <i />
              <b className="ht-size" ref={(el) => (sizeRefs.current[i] = el)} />
            </span>
          </span>
        ))}
      </motion.h1>
    </>
  );
}
