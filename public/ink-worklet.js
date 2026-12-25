/* global registerPaint */
/* CSS Paint worklet: draws the mask for the theme "ink bleed".
   --ink-t goes from 0 to 1. Pools of ink grow from the edges with ragged,
   marbled outlines and thin tendrils, small droplets land first, and at the
   end the whole area is covered. Used as mask-image: paint(ink). */

const POOLS = [
  // x, y (0..1), delay, speed, seed
  [1.0, 0.28, 0.0, 1.0, 1.3],
  [0.0, 0.0, 0.05, 0.9, 2.7],
  [0.0, 0.84, 0.12, 0.85, 4.1],
  [0.62, 1.0, 0.18, 0.8, 5.9],
  [0.86, 0.74, 0.1, 0.75, 7.2],
  [0.4, 0.38, 0.32, 0.7, 8.8],
  [0.18, 0.5, 0.28, 0.7, 10.4],
  [0.52, 0.0, 0.22, 0.75, 12.6],
];

const DROPS = [
  [0.71, 0.14, 1.6],
  [0.27, 0.22, 2.2],
  [0.12, 0.66, 3.4],
  [0.58, 0.57, 4.8],
  [0.86, 0.44, 6.1],
  [0.44, 0.83, 7.7],
  [0.33, 0.07, 9.1],
  [0.94, 0.62, 10.3],
];

/* smooth pseudo-noise around a circle, different for every seed */
function wobble(a, seed, t) {
  return (
    0.16 * Math.sin(3 * a + seed + t * 2.1) +
    0.11 * Math.sin(5 * a + seed * 1.7 - t * 3.3) +
    0.07 * Math.sin(9 * a + seed * 2.3 + t * 4.2) +
    0.04 * Math.sin(17 * a + seed * 3.1)
  );
}

/* smooth start and finish, steady in between, so the spread can be watched */
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

function blob(ctx, cx, cy, r, seed, t) {
  if (r <= 0) return;
  const n = 96;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    /* tendrils: a few sharp fingers that reach out further */
    const finger = Math.pow(Math.max(0, Math.sin(7 * a + seed * 4.1)), 18) * 0.35;
    const rr = r * (1 + wobble(a, seed, t) + finger);
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

class Ink {
  static get inputProperties() {
    return ["--ink-t"];
  }

  paint(ctx, size, props) {
    const t = parseFloat(String(props.get("--ink-t"))) || 0;
    const { width: w, height: h } = size;
    ctx.fillStyle = "#000";
    if (t >= 0.995) {
      ctx.fillRect(0, 0, w, h);
      return;
    }
    const big = Math.hypot(w, h);

    /* droplets land first, then soak outwards a little */
    DROPS.forEach(([x, y, seed]) => {
      const p = ease(t / 0.12);
      const r = big * (0.014 + 0.035 * ease((t - 0.1) / 0.6)) * p;
      blob(ctx, x * w, y * h, r, seed, t);
    });

    /* the pools spread at their own pace and finally cover everything */
    POOLS.forEach(([x, y, delay, speed, seed]) => {
      const p = ease(((t - delay * 0.6) / (0.95 - delay * 0.6)) * (0.75 + speed * 0.3));
      blob(ctx, x * w, y * h, big * 0.8 * p, seed, t);
    });
  }
}

registerPaint("ink", Ink);
