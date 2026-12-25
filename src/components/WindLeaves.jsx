import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

/* leaf colours from the site palette, with a few lighter ones so they read on the dark green */
const COLORS = ["#6b7f67", "#3e5a3f", "#c7cbb8", "#8fa28a", "#3d4337", "#a9b39c"];

const rand = (a, b) => a + Math.random() * (b - a);

function makeLeaf(W, H, anywhere) {
  const size = rand(9, 20);
  return {
    x: anywhere ? rand(-40, W) : rand(-120, -20),
    y: anywhere ? rand(-20, H * 0.9) : rand(-H * 0.2, H * 0.7),
    size,
    /* smaller leaves sit further back: slower and fainter */
    depth: (size - 9) / 11,
    vx: 0,
    vy: 0,
    angle: rand(0, Math.PI * 2),
    spin: rand(-2.2, 2.2),
    flip: rand(0, Math.PI * 2),
    flipSpeed: rand(2, 5),
    sway: rand(0, Math.PI * 2),
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
  };
}

function drawLeaf(ctx, l) {
  const s = l.size;
  ctx.save();
  ctx.translate(l.x, l.y);
  ctx.rotate(l.angle);
  /* tumbling: squash one side as the leaf turns over */
  ctx.scale(1, Math.max(0.15, Math.abs(Math.cos(l.flip))));
  ctx.globalAlpha = (0.45 + 0.5 * l.depth) * (l.page ? 0.7 : 1);
  ctx.fillStyle = l.color;
  ctx.beginPath();
  ctx.moveTo(-s, 0);
  ctx.quadraticCurveTo(-s * 0.2, -s * 0.75, s, 0);
  ctx.quadraticCurveTo(-s * 0.2, s * 0.75, -s, 0);
  ctx.fill();
  /* the vein down the middle, and a short stem */
  ctx.strokeStyle = "rgba(15,31,23,0.45)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-s * 1.35, 0);
  ctx.lineTo(s * 0.8, 0);
  ctx.stroke();
  ctx.restore();
}

/* Leaves carried by the wind. Moving the mouse or a finger sends a gust that
   pushes the leaves near it. Inside the hero they fill the hero; with "page"
   they drift over the whole window and fade out while any element matched by
   "hideOver" is on screen (the hero has its own leaves, the game needs a clear
   board). Never runs when the visitor prefers less motion. */
export default function WindLeaves({ active = true, page = false, hideOver = [] }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce || !active) return;
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const host = page ? window : canvas.closest("section") || canvas.parentElement;
    const hideKey = hideOver.join(",");
    let W = 0;
    let H = 0;
    const leaves = [];
    let raf = 0;
    let last = 0;
    let time = 0;
    let visible = true;
    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, t: 0 };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width;
      H = r.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const per = page ? 52000 : 28000;
      const count = Math.round(Math.min(page ? 26 : 44, Math.max(page ? 12 : 20, (W * H) / per)));
      while (leaves.length < count) leaves.push(makeLeaf(W, H, true));
      leaves.length = count;
    };

    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const now = performance.now();
      const dt = Math.max(16, now - pointer.t) / 1000;
      if (pointer.t && now - pointer.t < 120) {
        pointer.vx = (x - pointer.x) / dt;
        pointer.vy = (y - pointer.y) / dt;
      }
      pointer.x = x;
      pointer.y = y;
      pointer.t = now;
    };

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      time += dt;
      ctx.clearRect(0, 0, W, H);

      /* the wind blows to the right in slow gusts */
      const wind = 70 + 55 * Math.sin(time * 0.6) + 25 * Math.sin(time * 1.7);
      const fresh = performance.now() - pointer.t < 150;

      for (const l of leaves) {
        const k = 0.45 + 0.55 * l.depth;
        let ax = (wind * k - l.vx) * 1.4;
        let ay = (28 * k + 18 * Math.sin(l.sway) - l.vy) * 1.2;

        /* a gust from the pointer pushes leaves near it */
        if (fresh) {
          const dx = l.x - pointer.x;
          const dy = l.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 170 * 170) {
            const f = 1 - Math.sqrt(d2) / 170;
            ax += pointer.vx * f * 2.2;
            ay += pointer.vy * f * 2.2 - 60 * f;
            l.spin += (Math.random() - 0.5) * f * 2;
          }
        }

        l.vx += ax * dt;
        l.vy += ay * dt;
        l.x += l.vx * dt;
        l.y += l.vy * dt;
        l.sway += dt * 1.3;
        l.angle += l.spin * dt * (0.6 + Math.abs(l.vx) / 160);
        l.flip += l.flipSpeed * dt;
        l.spin *= 0.995;

        if (l.x > W + 40 || l.y > H + 40 || l.y < -H * 0.6) Object.assign(l, makeLeaf(W, H, false));
        l.page = page;
        drawLeaf(ctx, l);
      }
      raf = visible ? requestAnimationFrame(frame) : 0;
    };

    const play = () => {
      if (!raf && visible && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    let io;
    if (page) {
      /* fade away while the hero or the game is on screen */
      const covering = new Set();
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => (e.isIntersecting ? covering.add(e.target) : covering.delete(e.target)));
          visible = covering.size === 0;
          canvas.style.opacity = visible ? "1" : "0";
          if (visible) play();
          else setTimeout(() => !visible && stop(), 700);
        },
        { threshold: 0.15 }
      );
      document.querySelectorAll(hideKey).forEach((el) => io.observe(el));
    } else {
      io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) play();
        else stop();
      });
      io.observe(canvas);
    }
    const onVis = () => (document.hidden ? stop() : play());
    document.addEventListener("visibilitychange", onVis);
    host.addEventListener("pointermove", onMove, { passive: true });
    play();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      host.removeEventListener("pointermove", onMove);
    };
    // hideKey is the joined selector list, so a new array each render does not restart this
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, active, page, hideOver.join(",")]);

  if (reduce) return null;
  return (
    <canvas
      ref={ref}
      aria-hidden
      className={
        page
          ? "pointer-events-none fixed inset-0 z-[5] h-full w-full opacity-0 transition-opacity duration-700"
          : "pointer-events-none absolute inset-0 h-full w-full"
      }
    />
  );
}
