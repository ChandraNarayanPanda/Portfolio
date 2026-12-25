import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Check, Heart, Magnet, Pause, Play as PlayIcon, RotateCcw, Shield } from "lucide-react";
import { skillRows } from "../data/content";

const SKILLS = [...new Set(skillRows.flat())];
const BEST_KEY = "stack-catcher-best";
const LIVES = 3;
const MISSION_SIZE = 3;
const MAGNET_TIME = 1.2;
const MAGNET_RECHARGE = 8;

/* the site palette; the soft coral is only for bugs, so danger reads at a glance */
const C = {
  pine: "#1e3a2e",
  moss: "#3e5a3f",
  sage: "#6b7f67",
  cream: "#c7cbb8",
  text: "#eef0e7",
  ink: "#0f1f17",
  bug: "#d9826b",
};
const CHIP = [
  [C.sage, C.text],
  [C.moss, C.text],
];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function newMission() {
  const pool = [...SKILLS];
  const need = [];
  while (need.length < MISSION_SIZE) need.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return need;
}

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(v) {
  try {
    localStorage.setItem(BEST_KEY, String(v));
  } catch {
    /* private mode: the best score just lasts for this visit */
  }
}

function pill(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

/* The game itself: plain canvas, no React inside the loop. React only hears
   about score changes and the end of a round. */
function createGame(canvas, { onHud, onOver, reduce }) {
  const ctx = canvas.getContext("2d");
  let W = 0;
  let H = 0;
  let raf = 0;
  let last = 0;
  const keys = { left: false, right: false };
  let s;

  const basePw = () => clamp(W * 0.17, 84, 170);
  const paddleY = () => H - 34;

  const reset = () => {
    s = {
      running: false,
      time: 0,
      level: 1,
      score: 0,
      combo: 0,
      lives: LIVES,
      shield: false,
      shipped: 0,
      mission: newMission(),
      got: [],
      magnetUntil: 0,
      magnetAt: 0,
      magnetShown: true,
      spawnIn: 0.4,
      items: [],
      bits: [],
      texts: [],
      rings: [],
      caught: {},
      px: W / 2,
      target: W / 2,
      pw: basePw(),
      wideUntil: 0,
      shakeUntil: 0,
      flashUntil: 0,
    };
  };

  const hud = () =>
    onHud({
      score: s.score,
      combo: s.combo,
      lives: s.lives,
      level: s.level,
      shield: s.shield,
      shipped: s.shipped,
      magnet: s.time >= s.magnetAt,
      mission: s.mission.map((label) => ({ label, got: s.got.includes(label) })),
    });

  const float = (x, y, text, color, size = 15) => s.texts.push({ x, y, text, color, size, life: 1 });

  const burst = (x, y, color, n = 12) => {
    if (reduce) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 60 + Math.random() * 170;
      s.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, life: 1, color });
    }
  };

  const spawn = () => {
    const r = Math.random();
    const bugChance = Math.min(0.34, 0.18 + 0.025 * (s.level - 1));
    let item;
    if (s.lives < LIVES && r < 0.025) {
      item = { kind: "heart", w: 28, h: 26 };
    } else if (s.wideUntil <= s.time && r < 0.06) {
      item = { kind: "coffee", w: 30, h: 30 };
    } else if (!s.shield && r < 0.1) {
      item = { kind: "shield", w: 28, h: 32 };
    } else if (r < 0.1 + bugChance) {
      item = { kind: "bug", w: 32, h: 30 };
    } else {
      /* about a third of the skills are ones the stack still needs */
      const missing = s.mission.filter((m) => !s.got.includes(m));
      const wanted = missing.length && Math.random() < 0.35;
      const label = wanted ? pick(missing) : pick(SKILLS);
      ctx.font = "600 13px Inter, system-ui, sans-serif";
      const [bg, fg] = pick(CHIP);
      item = { kind: "skill", label, bg, fg, w: ctx.measureText(label).width + 24, h: 28 };
    }
    item.x = clamp(Math.random() * W, item.w / 2 + 8, W - item.w / 2 - 8);
    item.y = -item.h;
    item.vy = H * (0.27 + Math.random() * 0.12);
    item.sway = Math.random() * Math.PI * 2;
    s.items.push(item);
  };

  const comboWord = (c) =>
    c === 5 ? "Nice" : c === 10 ? "On fire" : c === 20 ? "Unstoppable" : c > 20 && c % 10 === 0 ? `${c} in a row` : "";

  const collect = (it) => {
    const y = paddleY() - 12;
    if (it.kind === "skill") {
      s.combo += 1;
      const mult = Math.min(5, 1 + Math.floor(s.combo / 5));
      let pts = 10 * mult;
      const needed = s.mission.includes(it.label) && !s.got.includes(it.label);
      if (needed) {
        s.got.push(it.label);
        pts += 30;
      }
      s.score += pts;
      s.caught[it.label] = (s.caught[it.label] || 0) + 1;
      float(it.x, y, needed ? `+${pts} for the stack` : mult > 1 ? `+${pts}  x${mult}` : `+${pts}`, C.text);
      burst(it.x, y, needed ? C.cream : it.bg);
      const word = comboWord(s.combo);
      if (word) float(W / 2, H * 0.36, word, C.cream, 26);
      if (s.got.length === MISSION_SIZE) {
        const bonus = 100 * s.level;
        s.score += bonus;
        s.shipped += 1;
        float(W / 2, H * 0.46, `Stack shipped  +${bonus}`, C.cream, 22);
        burst(W / 2, H * 0.46, C.cream, 40);
        s.mission = newMission();
        s.got = [];
      }
    } else if (it.kind === "bug") {
      if (s.shield) {
        s.shield = false;
        float(it.x, y, "Blocked", C.cream);
        burst(it.x, y, C.sage);
      } else {
        s.lives -= 1;
        s.combo = 0;
        s.shakeUntil = s.time + 0.28;
        s.flashUntil = s.time + 0.18;
        float(it.x, y, "Bug!  -1 life", C.bug);
        burst(it.x, y, C.bug);
        navigator.vibrate?.(60);
      }
    } else if (it.kind === "coffee") {
      s.wideUntil = s.time + 7;
      float(it.x, y, "Coffee: wide paddle", C.cream);
      burst(it.x, y, C.cream);
    } else if (it.kind === "shield") {
      s.shield = true;
      float(it.x, y, "Shield: next bug blocked", C.cream);
      burst(it.x, y, C.sage);
    } else if (it.kind === "heart") {
      s.lives = Math.min(LIVES, s.lives + 1);
      float(it.x, y, "+1 life", C.cream);
      burst(it.x, y, C.cream);
    }
    hud();
  };

  /* pulls nearby good things onto the paddle for a moment, then recharges */
  const magnet = () => {
    if (!s.running || s.time < s.magnetAt) return false;
    s.magnetUntil = s.time + MAGNET_TIME;
    s.magnetAt = s.time + MAGNET_RECHARGE;
    s.magnetShown = false;
    if (!reduce) for (let i = 0; i < 3; i++) s.rings.push({ r: 10, delay: i * 0.15, life: 1 });
    float(s.px, paddleY() - 40, "Magnet", C.cream);
    hud();
    return true;
  };

  const update = (dt) => {
    s.time += dt;
    const level = 1 + Math.floor(s.time / 20);
    if (level !== s.level) {
      s.level = level;
      float(W / 2, H * 0.4, `Level ${level}`, C.cream, 24);
      hud();
    }
    if (!s.magnetShown && s.time >= s.magnetAt) {
      s.magnetShown = true;
      hud();
    }
    const speed = 1 + 0.14 * (s.level - 1);

    s.spawnIn -= dt;
    if (s.spawnIn <= 0) {
      spawn();
      s.spawnIn = Math.max(0.34, 0.95 - 0.07 * (s.level - 1)) * (0.75 + Math.random() * 0.5);
    }

    const wantW = basePw() * (s.wideUntil > s.time ? 1.6 : 1);
    s.pw += (wantW - s.pw) * Math.min(1, dt * 10);
    if (keys.left) s.target -= W * 1.15 * dt;
    if (keys.right) s.target += W * 1.15 * dt;
    s.target = clamp(s.target, s.pw / 2, W - s.pw / 2);
    s.px += (s.target - s.px) * Math.min(1, dt * 18);

    const py = paddleY();
    const pulling = s.magnetUntil > s.time;
    s.items = s.items.filter((it) => {
      it.y += it.vy * speed * dt;
      it.sway += dt * 2;
      if (pulling && it.kind !== "bug" && it.y > H * 0.25) {
        it.x += (s.px - it.x) * Math.min(1, dt * 7);
        it.y += (py - it.y) * Math.min(1, dt * 3);
      }
      const bottom = it.y + it.h / 2;
      if (bottom >= py && it.y - it.h / 2 <= py + 14 && Math.abs(it.x - s.px) <= s.pw / 2 + it.w / 2) {
        collect(it);
        return false;
      }
      if (it.y - it.h / 2 > H) {
        if (it.kind === "skill" && s.combo > 0) {
          s.combo = 0;
          hud();
        }
        return false;
      }
      return true;
    });

    s.bits = s.bits.filter((b) => {
      b.life -= dt * 1.6;
      b.vy += 420 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      return b.life > 0;
    });
    s.texts = s.texts.filter((t) => {
      t.life -= dt * 0.9;
      t.y -= 36 * dt;
      return t.life > 0;
    });
    s.rings = s.rings.filter((r) => {
      if (r.delay > 0) {
        r.delay -= dt;
        return true;
      }
      r.r += W * 0.5 * dt;
      r.life -= dt * 1.4;
      return r.life > 0;
    });

    if (s.lives <= 0) {
      s.running = false;
      onOver({ score: s.score, caught: s.caught, level: s.level, shipped: s.shipped });
    }
  };

  const drawItem = (it) => {
    const x = it.x + (reduce ? 0 : Math.sin(it.sway) * 3);
    const y = it.y;
    if (it.kind === "skill") {
      const wanted = s.mission.includes(it.label) && !s.got.includes(it.label);
      pill(ctx, x - it.w / 2, y - it.h / 2, it.w, it.h, it.h / 2);
      ctx.fillStyle = wanted ? C.cream : it.bg;
      ctx.fill();
      if (wanted) {
        pill(ctx, x - it.w / 2 - 4, y - it.h / 2 - 4, it.w + 8, it.h + 8, it.h / 2 + 4);
        ctx.strokeStyle = "rgba(199,203,184,0.5)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.fillStyle = wanted ? C.ink : it.fg;
      ctx.font = "600 13px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(it.label, x, y + 1);
    } else if (it.kind === "bug") {
      ctx.strokeStyle = C.bug;
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      for (const side of [-1, 1]) {
        for (const k of [-7, 0, 7]) {
          ctx.beginPath();
          ctx.moveTo(x + side * 6, y + k);
          ctx.lineTo(x + side * 15, y + k + (k === 0 ? 0 : k > 0 ? 4 : -4));
          ctx.stroke();
        }
      }
      ctx.fillStyle = C.bug;
      ctx.beginPath();
      ctx.ellipse(x, y + 2, 9, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y - 11, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x, y + 13);
      ctx.stroke();
    } else if (it.kind === "coffee") {
      ctx.fillStyle = C.cream;
      pill(ctx, x - 11, y - 8, 20, 20, 4);
      ctx.fill();
      ctx.strokeStyle = C.cream;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + 10, y + 2, 5, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      for (const dx of [-5, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + dx, y - 11);
        ctx.quadraticCurveTo(x + dx + 4, y - 15, x + dx, y - 19);
        ctx.stroke();
      }
    } else if (it.kind === "shield") {
      ctx.fillStyle = C.sage;
      ctx.beginPath();
      ctx.moveTo(x, y - 15);
      ctx.lineTo(x + 13, y - 9);
      ctx.quadraticCurveTo(x + 12, y + 9, x, y + 16);
      ctx.quadraticCurveTo(x - 12, y + 9, x - 13, y - 9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = C.text;
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x - 1, y + 4);
      ctx.lineTo(x + 6, y - 4);
      ctx.stroke();
    } else if (it.kind === "heart") {
      ctx.fillStyle = C.cream;
      ctx.beginPath();
      ctx.moveTo(x, y + 10);
      ctx.bezierCurveTo(x - 16, y - 2, x - 9, y - 14, x, y - 6);
      ctx.bezierCurveTo(x + 9, y - 14, x + 16, y - 2, x, y + 10);
      ctx.fill();
    }
  };

  const draw = () => {
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    ctx.save();
    if (!reduce && s.shakeUntil > s.time) {
      ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
    }

    /* faint grid, like graph paper */
    ctx.strokeStyle = "rgba(199,203,184,0.05)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 40; x < W; x += 40) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, H);
    }
    for (let y = 40; y < H; y += 40) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(W, y + 0.5);
    }
    ctx.stroke();

    s.items.forEach(drawItem);

    const py = paddleY();

    /* magnet waves */
    s.rings.forEach((r) => {
      if (r.delay > 0) return;
      ctx.globalAlpha = Math.max(0, r.life) * 0.6;
      ctx.strokeStyle = C.cream;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.px, py + 7, r.r, Math.PI, Math.PI * 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    /* paddle */
    const wide = s.wideUntil > s.time;
    if (!reduce) {
      ctx.shadowColor = wide || s.magnetUntil > s.time ? "rgba(199,203,184,0.8)" : "rgba(199,203,184,0.45)";
      ctx.shadowBlur = wide ? 24 : 14;
    }
    pill(ctx, s.px - s.pw / 2, py, s.pw, 14, 7);
    ctx.fillStyle = C.cream;
    ctx.fill();
    ctx.shadowBlur = 0;
    if (s.shield) {
      pill(ctx, s.px - s.pw / 2 - 5, py - 5, s.pw + 10, 24, 12);
      ctx.strokeStyle = C.sage;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (wide && s.wideUntil - s.time < 2 && Math.floor(s.time * 6) % 2) {
      pill(ctx, s.px - s.pw / 2, py, s.pw, 14, 7);
      ctx.strokeStyle = C.sage;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    s.bits.forEach((b) => {
      ctx.globalAlpha = Math.max(0, b.life);
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x - 2, b.y - 2, 4, 4);
    });
    ctx.globalAlpha = 1;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    s.texts.forEach((t) => {
      ctx.font =
        t.size > 18 ? `900 ${t.size}px Archivo, Inter, sans-serif` : `700 ${t.size}px Inter, system-ui, sans-serif`;
      ctx.globalAlpha = Math.max(0, Math.min(1, t.life * 1.5));
      ctx.fillStyle = t.color;
      /* keep messages near the edge fully on the board */
      const half = ctx.measureText(t.text).width / 2 + 8;
      ctx.fillText(t.text, clamp(t.x, half, Math.max(half, W - half)), t.y);
    });
    ctx.globalAlpha = 1;
    ctx.restore();

    if (s.flashUntil > s.time) {
      ctx.fillStyle = "rgba(217,130,107,0.12)";
      ctx.fillRect(0, 0, W, H);
    }
  };

  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (s.running) update(dt);
    draw();
    raf = s.running ? requestAnimationFrame(frame) : 0;
  };

  const run = () => {
    s.running = true;
    last = performance.now();
    if (!raf) raf = requestAnimationFrame(frame);
  };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const nw = Math.max(1, r.width);
    const nh = Math.max(1, r.height);
    if (s && W && H) {
      const kx = nw / W;
      const ky = nh / H;
      s.items.forEach((it) => {
        it.x *= kx;
        it.y *= ky;
        it.vy *= ky;
      });
      s.px *= kx;
      s.target *= kx;
    }
    W = nw;
    H = nh;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (!s) reset();
    draw();
  };

  resize();

  return {
    keys,
    resize,
    magnet,
    start() {
      reset();
      hud();
      run();
    },
    pause() {
      if (!s.running) return false;
      s.running = false;
      keys.left = keys.right = false;
      return true;
    },
    resume: run,
    aim(x) {
      s.target = x;
    },
    destroy() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}

function Stat({ label, children }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] uppercase tracking-wider text-white/65">{label}</div>
      <div className="mt-0.5 font-display text-xl font-black tabular-nums md:text-2xl">{children}</div>
    </div>
  );
}

const EMPTY_HUD = {
  score: 0,
  combo: 0,
  lives: LIVES,
  level: 1,
  shield: false,
  shipped: 0,
  magnet: true,
  mission: [],
};

const roundBtn =
  "grid size-11 place-items-center rounded-full border border-white/20 text-white/80 transition hover:bg-lime hover:text-black";

export default function Play() {
  const reduce = useReducedMotion();
  const boardRef = useRef(null);
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const statusRef = useRef("idle");
  const lastTapRef = useRef(0);
  const [status, setStatusState] = useState("idle");
  const [hud, setHud] = useState(EMPTY_HUD);
  const [best, setBest] = useState(readBest);
  const [result, setResult] = useState(null);
  const [said, setSaid] = useState("");

  const setStatus = (v) => {
    statusRef.current = v;
    setStatusState(v);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const game = createGame(canvas, {
      reduce,
      onHud: setHud,
      onOver: ({ score, caught, level, shipped }) => {
        const newBest = score > readBest();
        if (newBest) {
          saveBest(score);
          setBest(score);
        }
        const list = Object.entries(caught).sort((a, b) => b[1] - a[1]);
        setResult({ score, newBest, level, shipped, list });
        statusRef.current = "over";
        setStatusState("over");
        setSaid(`Game over. You scored ${score} points${newBest ? ", a new best" : ""}.`);
      },
    });
    gameRef.current = game;
    const ro = new ResizeObserver(() => game.resize());
    ro.observe(canvas);
    return () => {
      ro.disconnect();
      game.destroy();
    };
  }, [reduce]);

  /* pause when the board scrolls away or the tab is hidden */
  useEffect(() => {
    const pause = () => {
      if (statusRef.current === "running" && gameRef.current?.pause()) {
        statusRef.current = "paused";
        setStatusState("paused");
        setSaid("Game paused.");
      }
    };
    const io = new IntersectionObserver(([e]) => !e.isIntersecting && pause(), { threshold: 0.25 });
    io.observe(boardRef.current);
    const onHide = () => document.hidden && pause();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);

  const start = () => {
    setResult(null);
    setSaid("Game started.");
    setStatus("running");
    gameRef.current.start();
    boardRef.current.focus({ preventScroll: true });
  };

  const togglePause = () => {
    if (statusRef.current === "running") {
      gameRef.current.pause();
      setStatus("paused");
      setSaid("Game paused.");
    } else if (statusRef.current === "paused") {
      setStatus("running");
      setSaid("Game resumed.");
      gameRef.current.resume();
      boardRef.current.focus({ preventScroll: true });
    }
  };

  const fireMagnet = () => {
    if (statusRef.current === "running") gameRef.current.magnet();
  };

  const aim = (e) => {
    if (statusRef.current !== "running") return;
    const r = canvasRef.current.getBoundingClientRect();
    gameRef.current.aim(e.clientX - r.left);
  };

  /* a double tap on the board fires the magnet */
  const onDown = (e) => {
    aim(e);
    const now = performance.now();
    if (now - lastTapRef.current < 320) fireMagnet();
    lastTapRef.current = now;
  };

  const onKey = (e, down) => {
    const k = e.key;
    const left = k === "ArrowLeft" || k === "a" || k === "A";
    const right = k === "ArrowRight" || k === "d" || k === "D";
    if (statusRef.current === "running" && (left || right)) {
      e.preventDefault();
      gameRef.current.keys[left ? "left" : "right"] = down;
      return;
    }
    if (!down) return;
    if (statusRef.current === "running" && (k === " " || k === "ArrowUp" || k === "w" || k === "W")) {
      e.preventDefault();
      fireMagnet();
    } else if (k === "p" || k === "P" || (k === "Escape" && statusRef.current === "running")) {
      togglePause();
    } else if ((k === " " || k === "Enter") && e.target === boardRef.current) {
      e.preventDefault();
      if (statusRef.current === "paused") togglePause();
      else if (statusRef.current !== "running") start();
    }
  };

  const playing = status === "running";
  const inRound = status === "running" || status === "paused";

  return (
    <section id="play" className="mt-28 md:mt-44">
      <div className="px-gutter">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <h2 className="font-display text-[14vw] font-black uppercase leading-none md:text-[min(6vw,9.6rem)]">
            <span className="silver-text">Take a</span>{" "}
            <span className="font-serif font-normal normal-case italic text-white/80">break</span>
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-white/60">
            A small game I built for this site. Catch the tools I work with,
            finish the stack, dodge the bugs, and use the magnet when it counts.
          </p>
        </div>

        <div className="mt-12 overflow-hidden rounded-2xl border border-white/10 bg-pine/40 md:mt-16">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-white/10 px-5 py-4 md:px-8">
            <div className="flex flex-wrap gap-x-8 gap-y-3">
              <Stat label="Score">{hud.score}</Stat>
              <Stat label="Combo">{hud.combo}</Stat>
              <Stat label="Level">{hud.level}</Stat>
              <Stat label="Best">{best}</Stat>
            </div>
            <div className="flex items-center gap-3">
              {hud.shield && <Shield size={18} className="text-lime" aria-label="Shield ready" />}
              <div className="flex gap-1.5" role="img" aria-label={`${hud.lives} of ${LIVES} lives left`}>
                {Array.from({ length: LIVES }, (_, i) => (
                  <Heart
                    key={i}
                    size={18}
                    aria-hidden
                    className={i < hud.lives ? "fill-lime text-lime" : "text-white/25"}
                  />
                ))}
              </div>
              {inRound && (
                <>
                  <button
                    type="button"
                    onClick={fireMagnet}
                    disabled={!hud.magnet || !playing}
                    aria-label={hud.magnet ? "Use magnet" : "Magnet recharging"}
                    className={`${roundBtn} disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-white/80`}
                  >
                    <Magnet size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={togglePause}
                    aria-label={playing ? "Pause game" : "Resume game"}
                    className={roundBtn}
                  >
                    {playing ? <Pause size={16} /> : <PlayIcon size={16} />}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* the stack to finish */}
          <div className="flex min-h-12 flex-wrap items-center gap-2 border-b border-white/10 px-5 py-2.5 md:px-8">
            <span className="text-[11px] uppercase tracking-wider text-white/65">
              {inRound
                ? `Ship this stack${hud.shipped ? ` · ${hud.shipped} shipped` : ""}`
                : "Ship a stack of 3 skills for a bonus"}
            </span>
            {inRound && (
              <ul className="flex flex-wrap gap-1.5" aria-label="Skills the stack needs">
                {hud.mission.map((m) => (
                  <li
                    key={m.label}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${
                      m.got ? "bg-lime font-medium text-black" : "border border-white/20 text-white/80"
                    }`}
                  >
                    {m.got && <Check size={12} aria-label="caught" />}
                    {m.label}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div
            ref={boardRef}
            tabIndex={0}
            role="group"
            aria-label="Stack Catcher game board"
            aria-describedby="play-help"
            onKeyDown={(e) => onKey(e, true)}
            onKeyUp={(e) => onKey(e, false)}
            onPointerMove={aim}
            onPointerDown={onDown}
            className={`relative aspect-[4/5] max-h-[78svh] w-full outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lime/70 sm:aspect-[16/10] lg:aspect-[16/7] short:aspect-auto short:h-[85svh] ${
              playing ? "touch-none" : "touch-pan-y"
            }`}
          >
            <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />

            {status !== "running" && (
              <div className="absolute inset-0 grid place-items-center overflow-y-auto bg-black/55 p-5 text-center backdrop-blur-[2px]">
                <div className="max-w-md">
                  {status === "idle" && (
                    <>
                      <p className="font-display text-3xl font-black uppercase md:text-5xl">
                        <span className="silver-text">Stack</span>{" "}
                        <span className="font-serif font-normal normal-case italic text-white/80">catcher</span>
                      </p>
                      <ul className="mx-auto mt-4 max-w-xs list-disc space-y-1.5 pl-4 text-left text-sm text-white/80 short:hidden">
                        <li>Catch skills for points. Every 5 in a row raises the multiplier.</li>
                        <li>Catch the 3 highlighted skills to ship a stack for a big bonus.</li>
                        <li>Magnet: double-tap, press Space or tap the magnet button.</li>
                        <li>A shield blocks one bug. Coffee widens your paddle.</li>
                        <li>Catch 3 bugs and the round is over.</li>
                      </ul>
                    </>
                  )}
                  {status === "paused" && (
                    <p className="font-serif text-3xl italic text-white/90 md:text-4xl">Paused</p>
                  )}
                  {status === "over" && result && (
                    <>
                      <p className="font-serif text-2xl italic text-white/80 md:text-3xl">Game over</p>
                      <p className="mt-1 font-display text-5xl font-black tabular-nums md:text-7xl">
                        <span className="silver-text">{result.score}</span>
                      </p>
                      <p className="mt-2 text-sm text-white/75">
                        {result.newBest ? "New best score!" : `Best: ${best}`} · level {result.level} ·{" "}
                        {result.shipped} {result.shipped === 1 ? "stack" : "stacks"} shipped
                      </p>
                      {result.list.length > 0 && (
                        <ul
                          aria-label="Skills you caught"
                          className="mt-4 flex max-h-24 flex-wrap justify-center gap-1.5 overflow-hidden short:hidden"
                        >
                          {result.list.slice(0, 8).map(([name, n]) => (
                            <li key={name} className="rounded-full border border-white/15 px-2.5 py-1 text-xs text-white/80">
                              {name} ×{n}
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                  <button
                    type="button"
                    onClick={status === "paused" ? togglePause : start}
                    className="tap mt-6 inline-flex items-center gap-2 rounded-full bg-lime px-6 py-3 text-sm font-medium text-black transition hover:bg-white"
                  >
                    {status === "over" ? <RotateCcw size={15} /> : <PlayIcon size={15} />}
                    {status === "idle" ? "Start game" : status === "paused" ? "Resume" : "Play again"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <p id="play-help" className="mt-4 text-sm text-white/60">
          Move with your mouse, the arrow keys or your finger. Space or a double tap fires the magnet. Press P to pause.
        </p>
        <p className="sr-only" aria-live="polite">
          {said}
        </p>
      </div>
    </section>
  );
}
