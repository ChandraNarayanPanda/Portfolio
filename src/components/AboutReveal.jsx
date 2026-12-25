import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowDown, Download } from "lucide-react";
import { contact } from "../data/content";

/* ---------- the painted sky: flowing swirl strokes, moons, a dark skyline ---------- */

/* same picture on every visit: a small seeded random generator */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const INK = ["rgba(238,240,231,0.55)", "rgba(199,203,184,0.6)", "rgba(107,127,103,0.75)", "rgba(62,90,63,0.85)", "rgba(15,31,23,0.9)"];

function paintSky(canvas) {
  const r = canvas.getBoundingClientRect();
  const W = Math.max(1, r.width);
  const H = Math.max(1, r.height);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const rand = seeded(7);

  ctx.fillStyle = "#0c1a12";
  ctx.fillRect(0, 0, W, H);

  /* swirl centres: two moons and a few smaller star whirls */
  const s = Math.min(W, H);
  const swirls = [
    { x: W * 0.78, y: H * 0.2, r: s * 0.13, k: 1 },
    { x: W * 0.16, y: H * 0.18, r: s * 0.08, k: -1 },
    { x: W * 0.47, y: H * 0.36, r: s * 0.16, k: 1 },
    { x: W * 0.3, y: H * 0.55, r: s * 0.07, k: -1 },
    { x: W * 0.9, y: H * 0.55, r: s * 0.08, k: 1 },
    { x: W * 0.62, y: H * 0.1, r: s * 0.05, k: -1 },
  ];

  /* flow direction: a slow rolling wind, bent around every whirl */
  const angleAt = (x, y) => {
    let vx = 1 + 0.6 * Math.sin(y / (H * 0.12) + x / (W * 0.4));
    let vy = 0.35 * Math.cos(x / (W * 0.15) + y / (H * 0.3));
    for (const w of swirls) {
      const dx = x - w.x;
      const dy = y - w.y;
      const d2 = dx * dx + dy * dy;
      const f = (w.r * w.r * 3.2) / (d2 + w.r * w.r * 0.4);
      vx += -dy / Math.sqrt(d2 + 1) * f * w.k;
      vy += (dx / Math.sqrt(d2 + 1)) * f * w.k;
    }
    return Math.atan2(vy, vx);
  };

  /* brush strokes along the flow, dark first so the light ones sit on top */
  const count = Math.min(3200, Math.round((W * H) / 380));
  ctx.lineCap = "round";
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < count / 2; i++) {
      let x = rand() * W;
      let y = rand() * H * 0.92;
      const ink = pass === 0 ? INK[2 + Math.floor(rand() * 3)] : INK[Math.floor(rand() * 3)];
      ctx.strokeStyle = ink;
      ctx.lineWidth = pass === 0 ? 1.6 + rand() * 2.6 : 0.7 + rand() * 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const steps = 10 + Math.floor(rand() * 26);
      for (let k = 0; k < steps; k++) {
        const a = angleAt(x, y);
        x += Math.cos(a) * 3.4;
        y += Math.sin(a) * 3.4;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  /* moons and stars: rings of strokes around each whirl, a glowing core */
  for (const w of swirls) {
    for (let ring = 1; ring <= 7; ring++) {
      const rr = (w.r * ring) / 6;
      ctx.strokeStyle = ring % 2 ? "rgba(238,240,231,0.5)" : "rgba(107,127,103,0.7)";
      ctx.lineWidth = 1 + rand() * 1.6;
      ctx.beginPath();
      const start = rand() * Math.PI * 2;
      ctx.arc(w.x, w.y, rr, start, start + Math.PI * (1.3 + rand() * 0.6));
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, w.r * 0.45);
    g.addColorStop(0, "rgba(238,240,231,0.95)");
    g.addColorStop(1, "rgba(238,240,231,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  /* skyline: roofs, towers and spires in near-black along the bottom */
  const base = H * 0.93;
  ctx.fillStyle = "#040a06";
  ctx.beginPath();
  ctx.moveTo(0, H);
  let x = 0;
  while (x < W) {
    const w = s * (0.02 + rand() * 0.05);
    const h = s * (0.04 + rand() * 0.1);
    ctx.lineTo(x, base - h);
    if (rand() < 0.45) {
      /* a pointed spire on this roof */
      const sh = s * (0.06 + rand() * 0.16);
      ctx.lineTo(x + w * 0.4, base - h);
      ctx.lineTo(x + w * 0.5, base - h - sh);
      ctx.lineTo(x + w * 0.6, base - h);
    }
    ctx.lineTo(x + w, base - h);
    x += w;
  }
  /* one tall cathedral spire, like the reel */
  const cx = W * 0.24;
  ctx.lineTo(W, base);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.05, base);
  ctx.lineTo(cx - s * 0.03, base - s * 0.2);
  ctx.lineTo(cx, base - s * 0.42);
  ctx.lineTo(cx + s * 0.03, base - s * 0.2);
  ctx.lineTo(cx + s * 0.05, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(0, base, W, H - base);
}

function Sky({ className = "", style }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    let t = 0;
    let lastW = 0;
    let lastH = 0;
    const draw = () => {
      const r = canvas.getBoundingClientRect();
      if (Math.abs(r.width - lastW) < 2 && Math.abs(r.height - lastH) < 2) return;
      lastW = r.width;
      lastH = r.height;
      paintSky(canvas);
    };
    draw();
    /* repaint only when the size really changes, once the resizing settles */
    const ro = new ResizeObserver(() => {
      clearTimeout(t);
      t = setTimeout(draw, 150);
    });
    ro.observe(canvas);
    return () => {
      ro.disconnect();
      clearTimeout(t);
    };
  }, []);
  return <motion.canvas ref={ref} aria-hidden className={`absolute inset-0 h-full w-full ${className}`} style={style} />;
}

/* ---------- the spotlit room inside the card ---------- */

function Spotlight({ headline, body }) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#060e09]">
      {/* the beam: falls from the top right onto the figure */}
      <div
        aria-hidden
        className="absolute -right-[6%] -top-[18%] h-[100%] w-[62%] origin-top-right rotate-[30deg] blur-xl"
        style={{
          background: "linear-gradient(200deg, rgba(238,240,231,0.85) 0%, rgba(199,203,184,0.35) 45%, transparent 85%)",
          clipPath: "polygon(38% 0, 62% 0, 100% 100%, 0 100%)",
        }}
      />
      {/* pool of light on the floor */}
      <div
        aria-hidden
        className="absolute bottom-[6%] left-1/2 h-[14%] w-[46%] -translate-x-1/2 rounded-[50%] blur-2xl"
        style={{ background: "radial-gradient(closest-side, rgba(238,240,231,0.35), transparent)" }}
      />
      {/* dust in the beam */}
      <div aria-hidden className="about-dust absolute inset-0" />

      {/* the figure, in monochrome green */}
      <img
        src="/images/intro-casual.webp"
        srcSet="/images/intro-casual-480.webp 480w, /images/intro-casual-800.webp 800w, /images/intro-casual.webp 1200w"
        sizes="(min-width: 768px) 30vw, 60vw"
        alt=""
        loading="lazy"
        decoding="async"
        width="1200"
        height="1607"
        className="absolute bottom-[4%] left-1/2 h-[60%] w-auto max-w-none -translate-x-1/2 object-contain md:h-[64%]"
        style={{ filter: "grayscale(1) contrast(1.2) brightness(0.85) drop-shadow(0 0 36px rgba(238,240,231,0.22))" }}
      />
      {/* tint everything in the palette's green */}
      <div aria-hidden className="absolute inset-0 bg-[#6b7f67] mix-blend-color" />
      {/* darken the edges of the room */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{ background: "radial-gradient(ellipse 75% 70% at 55% 55%, transparent 40%, rgba(4,10,6,0.85) 100%)" }}
      />

      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-1/2"
        style={{ background: "linear-gradient(to top, rgba(4,10,6,0.92), rgba(4,10,6,0.55) 45%, transparent)" }}
      />
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-1/4"
        style={{ background: "linear-gradient(to bottom, rgba(4,10,6,0.8), transparent)" }}
      />

      {headline}
      {body}
    </div>
  );
}

function Headline({ style }) {
  return (
    <motion.div
      style={style}
      className="absolute inset-x-0 top-[calc(5.5rem+env(safe-area-inset-top,0px))] flex flex-wrap items-start justify-between gap-3 px-gutter"
    >
      <p className="max-w-[22rem] text-xs font-semibold uppercase tracking-[0.18em] text-[#eef0e7] md:text-sm">
        Turning ideas into fast, useful web apps
      </p>
      <p className="text-[11px] uppercase tracking-[0.18em] text-[#c7cbb8] md:text-xs">
        Based in {contact.location.split(",")[0]} · Open to work
      </p>
    </motion.div>
  );
}

function Body({ style }) {
  return (
    <motion.div
      style={style}
      className="absolute inset-x-0 bottom-[max(2rem,env(safe-area-inset-bottom,0px))] flex flex-col gap-5 px-gutter md:flex-row md:items-end md:justify-between"
    >
      <div className="max-w-xl">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#c7cbb8]">Final-year B.Tech CSE · Bhubaneswar</p>
        <p className="mt-2 text-sm leading-relaxed text-[#eef0e7] md:text-base">
          I build responsive web apps with React and Tailwind CSS, back-end APIs with Flask and FastAPI, and machine
          learning models in Python.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <a
          href="#about-story"
          className="tap inline-flex items-center gap-1.5 rounded-full bg-[#c7cbb8] px-5 py-2.5 text-sm font-medium text-[#0f1f17] transition-colors hover:bg-[#eef0e7]"
        >
          Read my story <ArrowDown size={14} />
        </a>
        <a
          href="/resume.pdf"
          download
          className="tap inline-flex items-center gap-1.5 rounded-full border border-[#eef0e7]/50 px-5 py-2.5 text-sm text-[#eef0e7] transition-colors hover:bg-[#eef0e7] hover:text-[#0f1f17]"
        >
          <Download size={14} /> Resume
        </a>
      </div>
    </motion.div>
  );
}

const DUST_CSS = `
.about-dust {
  background-image:
    radial-gradient(1.5px 1.5px at 62% 22%, rgba(238,240,231,.7), transparent),
    radial-gradient(1px 1px at 55% 35%, rgba(238,240,231,.6), transparent),
    radial-gradient(1.5px 1.5px at 70% 41%, rgba(238,240,231,.5), transparent),
    radial-gradient(1px 1px at 48% 52%, rgba(238,240,231,.6), transparent),
    radial-gradient(1px 1px at 66% 60%, rgba(238,240,231,.5), transparent),
    radial-gradient(1.5px 1.5px at 58% 70%, rgba(238,240,231,.4), transparent),
    radial-gradient(1px 1px at 75% 28%, rgba(238,240,231,.5), transparent);
  animation: about-dust 9s ease-in-out infinite alternate;
}
@keyframes about-dust { to { transform: translate(-1.5%, 2.5%); } }
@media (prefers-reduced-motion: reduce) { .about-dust { animation: none; } }
`;

/* ---------- the sequence ---------- */

/* light silver letters with a soft shadow, the same in either theme */
const WORD = {
  backgroundImage: "linear-gradient(180deg, #ffffff 10%, #eef0e7 45%, #c7cbb8 100%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
  filter: "drop-shadow(0 6px 18px rgba(0,0,0,0.55))",
  paddingTop: "0.08em",
};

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

/* The About opening: a painted night sky with a small "ABOUT ME" card. As you
   scroll, ABOUT slides left and ME right while the card grows into a spotlit
   room, then fills the screen and the words about me fade in. */
export default function AboutReveal() {
  const reduce = useReducedMotion();
  const wrapRef = useRef(null);
  const { scrollYProgress: p } = useScroll({ target: wrapRef, offset: ["start start", "end end"] });
  const wide = useWide();

  /* card window: small square -> wide frame -> full screen */
  const insetY = useTransform(p, [0, 0.12, 0.45, 0.7], wide ? [32, 32, 18, 0] : [33, 33, 20, 0]);
  const insetX = useTransform(p, [0, 0.12, 0.45, 0.7], wide ? [36, 36, 12, 0] : [20, 20, 6, 0]);
  const radius = useTransform(p, [0.45, 0.7], [28, 0]);
  const clip = useMotionTemplate`inset(${insetY}% ${insetX}% ${insetY}% ${insetX}% round ${radius}px)`;

  const sceneOpacity = useTransform(p, [0.1, 0.3], [0, 1]);
  const skyOpacity = useTransform(p, [0.55, 0.75], [1, 0]);
  const skyScale = useTransform(p, [0, 0.75], [1, 1.18]);

  /* ABOUT goes left, ME goes right */
  const aboutX = useTransform(p, [0.12, 0.5], ["0vw", "-62vw"]);
  const meX = useTransform(p, [0.12, 0.5], ["0vw", "62vw"]);
  const wordsOpacity = useTransform(p, [0.5, 0.62], [1, 0]);

  const textY = useTransform(p, [0.7, 0.86], [24, 0]);
  const textOpacity = useTransform(p, [0.7, 0.86], [0, 1]);

  const words = (
    <h2 className="sr-only" id="about-title">
      About me
    </h2>
  );

  if (reduce) {
    return (
      <div className="relative ml-[calc(50%-50vw)] w-screen">
        <style>{DUST_CSS}</style>
        {words}
        <div className="relative h-[min(92svh,820px)] min-h-[560px] overflow-hidden">
          <Sky />
          <div className="absolute inset-[5%] overflow-hidden rounded-3xl md:inset-x-[8%]">
            <Spotlight headline={<Headline />} body={<Body />} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="relative ml-[calc(50%-50vw)] h-[260svh] w-screen md:h-[320svh]">
      <style>{DUST_CSS}</style>
      <div className="sticky top-0 h-svh min-h-[520px] overflow-hidden bg-[#0c1a12]">
        {words}
        <Sky style={{ opacity: skyOpacity, scale: skyScale }} />

        {/* the card: a full-screen room seen through a window that keeps growing */}
        <motion.div className="absolute inset-0 bg-[#0b140f]" style={{ clipPath: clip, WebkitClipPath: clip }}>
          <motion.div className="absolute inset-0" style={{ opacity: sceneOpacity }}>
            <Spotlight
              headline={<Headline style={{ opacity: textOpacity, y: textY }} />}
              body={<Body style={{ opacity: textOpacity, y: textY }} />}
            />
          </motion.div>
        </motion.div>

        {/* the two words, over everything, sliding apart */}
        <motion.div
          aria-hidden
          style={{ opacity: wordsOpacity }}
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center font-display text-[15vw] font-black uppercase leading-[0.92] md:text-[min(8vw,9rem)]"
        >
          <motion.span style={{ x: aboutX, ...WORD }} className="block">
            About
          </motion.span>
          <motion.span style={{ x: meX, ...WORD }} className="block">
            Me
          </motion.span>
        </motion.div>
      </div>
    </div>
  );
}
