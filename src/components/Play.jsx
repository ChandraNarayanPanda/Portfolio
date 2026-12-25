import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "framer-motion";
import { Heart, Pause, Play as PlayIcon, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { skillRows } from "../data/content";

const SKILLS = [...new Set(skillRows.flat())];
const BEST_KEY = "stack-slicer-best";
const LIVES = 3;
const ERROR_MS = 1000;

/* the site palette; coral is only for viruses, so danger reads at a glance */
const C = {
  pine: "#1e3a2e",
  moss: "#3e5a3f",
  sage: "#6b7f67",
  cream: "#c7cbb8",
  text: "#eef0e7",
  ink: "#0f1f17",
  virus: "#e0604f",
  virusDark: "#8f3328",
};

/* fruit skins: the palette plus a few soft fruit tints that sit well on dark green */
const SKINS = ["#c7cbb8", "#8fa28a", "#5f7a5c", "#ddb68b", "#b9c68c", "#a98aa4", "#d7c48f"];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(hex, to, t) {
  const a = rgb(hex);
  const b = rgb(to);
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
}
function isLight(hex) {
  const [r, g, b] = rgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.5;
}

/* distance from a circle centre to a line segment, to test a slice */
function hits(ax, ay, bx, by, cx, cy, r) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((cx - ax) * dx + (cy - ay) * dy) / len2, 0, 1);
  const px = ax + t * dx - cx;
  const py = ay + t * dy - cy;
  return px * px + py * py <= r * r;
}

const SOUND_KEY = "stack-slicer-sound";

function readSoundOn() {
  try {
    return localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

/* All game sounds are made on the fly with the Web Audio API: no files.
   The context is created on the first Start click, so browsers allow it. */
function createSound() {
  let ac = null;
  let master = null;
  let noise = null;
  let on = readSoundOn();
  let lastSwoosh = 0;

  const ensure = () => {
    if (ac) return ac;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    ac = new Ctx();
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 6;
    master = ac.createGain();
    master.gain.value = 0.5;
    master.connect(comp);
    comp.connect(ac.destination);
    /* one second of white noise, reused for every slice */
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ac;
  };

  const ready = () => on && ac && ac.state === "running";

  const noiseBurst = (t, dur, type, f0, f1, q, vol) => {
    const src = ac.createBufferSource();
    src.buffer = noise;
    src.playbackRate.value = rand(0.9, 1.1);
    const f = ac.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t, rand(0, 0.5), dur + 0.05);
  };

  const tone = (t, type, f0, f1, dur, vol) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  };

  const stopVoice = () => {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      /* no speech in this browser */
    }
  };

  return {
    /* call from a click: creates or wakes the audio context */
    resume() {
      if (!on) return;
      const a = ensure();
      if (a && a.state !== "running") a.resume().catch(() => {});
    },
    state: () => (ac ? ac.state : "none"),
    isOn: () => on,
    setOn(v) {
      on = v;
      try {
        localStorage.setItem(SOUND_KEY, v ? "on" : "off");
      } catch {
        /* private mode: the choice lasts for this visit */
      }
      if (v) this.resume();
      else stopVoice();
    },
    /* a wet, juicy slice: bright swish + squelch + a tiny pop */
    cut() {
      if (!ready()) return;
      const t = ac.currentTime + 0.001;
      const k = rand(0.85, 1.2);
      noiseBurst(t, rand(0.06, 0.09), "bandpass", 5200 * k, 1800 * k, 1.2, 0.55);
      noiseBurst(t + 0.012, 0.12, "lowpass", 2400 * k, 260, 4, 0.5);
      tone(t + 0.01, "sine", rand(320, 500), rand(140, 200), 0.09, 0.32);
    },
    /* the blade cutting the air, at most a few times a second */
    swoosh() {
      if (!ready()) return;
      const now = performance.now();
      if (now - lastSwoosh < 260) return;
      lastSwoosh = now;
      noiseBurst(ac.currentTime + 0.001, 0.18, "bandpass", 900, 3400, 0.8, 0.12);
    },
    /* a dull thud when a fruit drops */
    thud() {
      if (!ready()) return;
      const t = ac.currentTime + 0.001;
      tone(t, "sine", 120, 55, 0.22, 0.5);
      noiseBurst(t, 0.08, "lowpass", 500, 120, 1, 0.25);
    },
    /* "Error. Error." in a robotic voice, over a buzz and two falling beeps */
    error() {
      if (!ready()) return;
      const t = ac.currentTime + 0.001;
      const buzz = ac.createOscillator();
      buzz.type = "sawtooth";
      buzz.frequency.value = 110;
      const ring = ac.createOscillator();
      ring.type = "square";
      ring.frequency.value = 31;
      const ringGain = ac.createGain();
      ringGain.gain.value = 0;
      ring.connect(ringGain.gain);
      const lp = ac.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 1400;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.3, t + 0.03);
      g.gain.setValueAtTime(0.3, t + 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1);
      buzz.connect(ringGain).connect(lp).connect(g).connect(master);
      buzz.start(t);
      ring.start(t);
      buzz.stop(t + 1.05);
      ring.stop(t + 1.05);
      tone(t, "square", 1200, 500, 0.14, 0.18);
      tone(t + 0.18, "square", 900, 300, 0.16, 0.18);

      const synth = window.speechSynthesis;
      if (!synth || typeof SpeechSynthesisUtterance === "undefined") return;
      try {
        synth.cancel();
        const u = new SpeechSynthesisUtterance("Error. Error.");
        const voices = synth.getVoices();
        const voice = voices.find((v) => /^en[-_]/i.test(v.lang)) || voices[0];
        if (voice) u.voice = voice;
        u.lang = voice ? voice.lang : "en-US";
        u.pitch = 0.1;
        u.rate = 0.8;
        u.volume = 1;
        synth.speak(u);
      } catch {
        /* the buzz and beeps still play */
      }
    },
    stopVoice,
    close() {
      stopVoice();
      ac?.close().catch(() => {});
      ac = null;
    },
  };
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

/* The game itself: plain canvas, no React inside the loop. React only hears
   about score changes, a sliced virus and the end of a round. */
function createGame(canvas, { onHud, onVirus, onOver, reduce, sound }) {
  const ctx = canvas.getContext("2d");
  let W = 0;
  let H = 0;
  let raf = 0;
  let last = 0;
  const keys = { left: false, right: false, up: false, down: false, slice: false };
  const cursor = { x: 0, y: 0, shown: false };
  let s;

  const radius = () => clamp(Math.min(W, H) * 0.075, 24, 42);

  const reset = () => {
    s = {
      running: false,
      time: 0,
      level: 1,
      score: 0,
      combo: 0,
      best: 0,
      lives: LIVES,
      tossIn: 0.6,
      objs: [],
      halves: [],
      drops: [],
      splats: [],
      texts: [],
      trail: [],
      stroke: { count: 0, at: -9 },
      sliced: {},
      shakeUntil: 0,
      last: null,
    };
    cursor.x = W / 2;
    cursor.y = H / 2;
  };

  const hud = () =>
    onHud({ score: s.score, combo: s.combo, lives: s.lives, level: s.level });

  const float = (x, y, text, color, size = 16) =>
    s.texts.push({ x, y, text, color, size, life: 1 });

  const shortName = (label, r) => {
    ctx.font = "700 13px Inter, system-ui, sans-serif";
    let t = label.replace(/\.js$/i, "");
    if (ctx.measureText(t).width <= r * 1.6) return { inside: t, full: t === label ? "" : label };
    const words = t.split(/[\s-]+/).filter(Boolean);
    t = words.length > 1 ? words.map((w) => w[0]).join("").toUpperCase() : t.slice(0, 4);
    return { inside: t, full: label };
  };

  /* throw a few things up from below the board */
  const toss = () => {
    const r = radius();
    const speedK = Math.min(1.6, 1 + 0.07 * (s.level - 1));
    const g = H * 1.15 * speedK;
    const count = 1 + Math.floor(Math.random() * Math.min(5, 1 + Math.ceil(s.level / 2)));
    const virusChance = Math.min(0.32, 0.1 + 0.035 * (s.level - 1));
    for (let i = 0; i < count; i++) {
      const virus = Math.random() < virusChance;
      /* viruses come up through the middle of the board */
      const x = virus ? rand(W * 0.3, W * 0.7) : rand(W * 0.12, W * 0.88);
      const peak = rand(H * 0.5, H * 0.85);
      const vy = -Math.sqrt(2 * g * peak);
      const up = -vy / g;
      const tx = virus ? rand(W * 0.35, W * 0.65) : rand(W * 0.15, W * 0.85);
      const o = {
        kind: virus ? "virus" : "fruit",
        x,
        y: H + r,
        vx: (tx - x) / (2 * up),
        vy,
        g,
        r: virus ? r * 0.9 : r,
        rot: rand(0, Math.PI * 2),
        spin: rand(-2.5, 2.5),
        delay: i * rand(0.08, 0.22),
        pulse: rand(0, Math.PI * 2),
      };
      if (!virus) {
        o.label = pick(SKILLS);
        o.skin = pick(SKINS);
        Object.assign(o, shortName(o.label, o.r));
      }
      s.objs.push(o);
    }
  };

  const splitFruit = (o, angle) => {
    const n = { x: -Math.sin(angle), y: Math.cos(angle) };
    for (const side of [-1, 1]) {
      s.halves.push({
        x: o.x + n.x * side * 4,
        y: o.y + n.y * side * 4,
        vx: o.vx * 0.4 + n.x * side * rand(90, 150),
        vy: Math.min(o.vy, 0) * 0.3 + n.y * side * rand(90, 150) - 80,
        g: o.g,
        r: o.r,
        rot: angle,
        spin: side * rand(2, 4.5),
        side,
        skin: o.skin,
        life: 2.5,
      });
    }
    if (!reduce) {
      for (let i = 0; i < 16; i++) {
        const a = rand(0, Math.PI * 2);
        const v = rand(60, 260);
        s.drops.push({ x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 1, color: o.skin, r: rand(1.5, 4) });
      }
    }
    s.splats.push({
      x: o.x,
      y: o.y,
      r: o.r * 1.1,
      color: o.skin,
      life: 1,
      dots: Array.from({ length: 6 }, () => ({ a: rand(0, Math.PI * 2), d: rand(1, 1.8), r: rand(0.12, 0.3) })),
    });
  };

  const sliceSegment = (ax, ay, bx, by) => {
    const angle = Math.atan2(by - ay, bx - ax);
    for (const o of s.objs) {
      if (o.dead || o.delay > 0) continue;
      if (!hits(ax, ay, bx, by, o.x, o.y, o.r)) continue;
      if (o.kind === "virus") {
        o.dead = true;
        s.running = false;
        s.virusAt = { x: o.x, y: o.y };
        navigator.vibrate?.([80, 40, 120]);
        onVirus({ score: s.score, level: s.level, sliced: s.sliced });
        return;
      }
      o.dead = true;
      splitFruit(o, angle);
      sound.cut();
      s.combo += 1;
      s.sliced[o.label] = (s.sliced[o.label] || 0) + 1;
      if (s.time - s.stroke.at > 0.35) s.stroke.count = 0;
      s.stroke.count += 1;
      s.stroke.at = s.time;
      const mult = Math.min(5, 1 + Math.floor(s.combo / 8));
      const pts = 10 * mult;
      s.score += pts;
      float(o.x, o.y - o.r - 8, mult > 1 ? `+${pts} x${mult}` : `+${pts}`, C.text);
      if (s.stroke.count >= 3) {
        const bonus = 10 * s.stroke.count;
        s.score += bonus;
        float(W / 2, H * 0.3, `${s.stroke.count} in one swipe  +${bonus}`, C.cream, 24);
      }
      const word = s.combo === 10 ? "Sharp" : s.combo === 20 ? "On fire" : s.combo === 40 ? "Unstoppable" : "";
      if (word) float(W / 2, H * 0.42, word, C.cream, 28);
      hud();
    }
  };

  /* pointer or keyboard blade: each new point slices along the segment from the last one */
  const addPoint = (x, y, fresh) => {
    if (!s.running) return;
    const p = { x, y, t: s.time };
    if (fresh || !s.last) {
      s.last = p;
      s.lastAt = performance.now();
      s.trail.push({ ...p, gap: true });
      return;
    }
    const d = Math.hypot(x - s.last.x, y - s.last.y);
    if (d < 4) return;
    /* a fast swipe makes the blade whoosh */
    const now = performance.now();
    if (s.lastAt && d / Math.max(1, now - s.lastAt) > 1.4) sound.swoosh();
    s.lastAt = now;
    sliceSegment(s.last.x, s.last.y, x, y);
    s.last = p;
    s.trail.push(p);
  };

  const endStroke = () => {
    if (s) s.last = null;
  };

  const update = (dt) => {
    s.time += dt;
    const level = 1 + Math.floor(s.time / 20);
    if (level !== s.level) {
      s.level = level;
      float(W / 2, H * 0.36, `Level ${level}`, C.cream, 26);
      hud();
    }

    s.tossIn -= dt;
    if (s.tossIn <= 0) {
      toss();
      s.tossIn = Math.max(0.75, 1.7 - 0.1 * (s.level - 1)) * rand(0.85, 1.15);
    }

    /* keyboard blade */
    if (keys.left || keys.right || keys.up || keys.down) {
      const sp = Math.min(W, H) * 1.1 * dt;
      const nx = clamp(cursor.x + (keys.right - keys.left) * sp, 0, W);
      const ny = clamp(cursor.y + (keys.down - keys.up) * sp, 0, H);
      if (keys.slice) {
        if (!s.last) addPoint(cursor.x, cursor.y, true);
        addPoint(nx, ny, false);
      }
      cursor.x = nx;
      cursor.y = ny;
      cursor.shown = true;
    }

    for (const o of s.objs) {
      if (o.delay > 0) {
        o.delay -= dt;
        continue;
      }
      o.vy += o.g * dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.rot += o.spin * dt;
      o.pulse += dt * 6;
      if (!o.dead && o.vy > 0 && o.y - o.r > H) {
        o.dead = true;
        if (o.kind === "fruit") {
          s.lives -= 1;
          s.combo = 0;
          s.shakeUntil = s.time + 0.25;
          float(clamp(o.x, 40, W - 40), H - 28, "Missed", C.virus, 15);
          sound.thud();
          hud();
        }
      }
    }
    s.objs = s.objs.filter((o) => !o.dead);

    s.halves = s.halves.filter((h) => {
      h.vy += h.g * 0.9 * dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.rot += h.spin * dt;
      h.life -= dt;
      return h.life > 0 && h.y - h.r < H + 20;
    });
    s.drops = s.drops.filter((d) => {
      d.vy += 520 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt * 1.4;
      return d.life > 0;
    });
    s.splats = s.splats.filter((p) => (p.life -= dt * 0.45) > 0);
    s.texts = s.texts.filter((t) => {
      t.life -= dt * 0.85;
      t.y -= 34 * dt;
      return t.life > 0;
    });
    s.trail = s.trail.filter((p) => s.time - p.t < 0.2);

    if (s.lives <= 0) {
      s.running = false;
      onOver({ score: s.score, level: s.level, sliced: s.sliced, reason: "lives" });
    }
  };

  const drawFruit = (o) => {
    const { x, y, r } = o;
    ctx.save();
    ctx.translate(x, y);
    /* body with a soft light from the top left */
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    g.addColorStop(0, mix(o.skin, "#ffffff", 0.35));
    g.addColorStop(0.7, o.skin);
    g.addColorStop(1, mix(o.skin, "#0f1f17", 0.35));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    /* stem and leaf, turning with the fruit */
    ctx.save();
    ctx.rotate(o.rot * 0.35);
    ctx.strokeStyle = "#5a4a32";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.85);
    ctx.quadraticCurveTo(r * 0.08, -r * 1.1, r * 0.02, -r * 1.22);
    ctx.stroke();
    ctx.fillStyle = "#7fa06f";
    ctx.beginPath();
    ctx.ellipse(r * 0.28, -r * 1.08, r * 0.26, r * 0.11, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    /* shine */
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.38, -r * 0.42, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2);
    ctx.fill();
    /* the skill on the skin */
    ctx.fillStyle = isLight(o.skin) ? C.ink : C.text;
    ctx.font = "700 13px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(o.inside, 0, 2);
    ctx.restore();
    if (o.full) {
      ctx.font = "600 11px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(238,240,231,0.85)";
      ctx.fillText(o.full, x, y + r + 13);
    }
  };

  const drawVirus = (o) => {
    const { x, y } = o;
    const r = o.r * (reduce ? 1 : 1 + Math.sin(o.pulse) * 0.06);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(o.rot);
    ctx.strokeStyle = C.virusDark;
    ctx.fillStyle = C.virus;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
      ctx.lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35, r * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, "#f2917f");
    g.addColorStop(1, C.virus);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(-o.rot);
    /* angry little face */
    ctx.fillStyle = C.ink;
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.1, r * 0.12, 0, Math.PI * 2);
    ctx.arc(r * 0.3, -r * 0.1, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -r * 0.35);
    ctx.lineTo(-r * 0.15, -r * 0.22);
    ctx.moveTo(r * 0.45, -r * 0.35);
    ctx.lineTo(r * 0.15, -r * 0.22);
    ctx.moveTo(-r * 0.25, r * 0.35);
    ctx.quadraticCurveTo(0, r * 0.18, r * 0.25, r * 0.35);
    ctx.stroke();
    ctx.restore();
  };

  const drawHalf = (h) => {
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(h.rot);
    ctx.globalAlpha = Math.min(1, h.life * 2);
    const from = h.side < 0 ? Math.PI : 0;
    ctx.fillStyle = h.skin;
    ctx.beginPath();
    ctx.arc(0, 0, h.r, from, from + Math.PI);
    ctx.closePath();
    ctx.fill();
    /* the juicy cut face */
    ctx.fillStyle = mix(h.skin, "#fff8e6", 0.55);
    ctx.beginPath();
    ctx.ellipse(0, 0, h.r * 0.95, h.r * 0.16, 0, from, from + Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  const draw = () => {
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    ctx.save();
    if (!reduce && s.shakeUntil > s.time) {
      ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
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

    /* juice splashes left on the board */
    for (const p of s.splats) {
      ctx.globalAlpha = p.life * 0.28;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      for (const d of p.dots) {
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(d.a) * p.r * d.d, p.y + Math.sin(d.a) * p.r * d.d, p.r * d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    for (const o of s.objs) if (o.delay <= 0) (o.kind === "virus" ? drawVirus : drawFruit)(o);
    s.halves.forEach(drawHalf);

    for (const d of s.drops) {
      ctx.globalAlpha = Math.max(0, d.life);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* the blade: a glowing line that thins and fades at its tail */
    const pts = s.trail;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      if (b.gap) continue;
      const age = (s.time - b.t) / 0.2;
      ctx.strokeStyle = `rgba(238,240,231,${Math.max(0, 1 - age)})`;
      ctx.lineWidth = Math.max(1, 7 * (1 - age));
      ctx.lineCap = "round";
      if (!reduce) {
        ctx.shadowColor = "rgba(199,203,184,0.9)";
        ctx.shadowBlur = 12;
      }
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    /* keyboard blade cursor */
    if (cursor.shown) {
      ctx.strokeStyle = keys.slice ? C.text : "rgba(238,240,231,0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cursor.x, cursor.y, keys.slice ? 10 : 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cursor.x - 5, cursor.y);
      ctx.lineTo(cursor.x + 5, cursor.y);
      ctx.moveTo(cursor.x, cursor.y - 5);
      ctx.lineTo(cursor.x, cursor.y + 5);
      ctx.stroke();
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const t of s.texts) {
      ctx.font = t.size > 18 ? `900 ${t.size}px Archivo, Inter, sans-serif` : `700 ${t.size}px Inter, system-ui, sans-serif`;
      ctx.globalAlpha = Math.max(0, Math.min(1, t.life * 1.5));
      ctx.fillStyle = t.color;
      const half = ctx.measureText(t.text).width / 2 + 8;
      ctx.fillText(t.text, clamp(t.x, half, Math.max(half, W - half)), t.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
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
    s.last = null;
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
      for (const o of [...s.objs, ...s.halves]) {
        o.x *= kx;
        o.y *= ky;
        o.vy *= ky;
        o.vx *= kx;
        o.g *= ky;
      }
      cursor.x *= kx;
      cursor.y *= ky;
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
    addPoint,
    endStroke,
    start() {
      reset();
      hud();
      run();
    },
    pause() {
      if (!s.running) return false;
      s.running = false;
      Object.keys(keys).forEach((k) => (keys[k] = false));
      return true;
    },
    resume: run,
    clear() {
      reset();
      draw();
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

/* counts the final score up from zero */
function CountUp({ value, reduce }) {
  const [shown, setShown] = useState(reduce ? value : 0);
  useEffect(() => {
    if (reduce) return;
    let raf;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 1100);
      setShown(Math.round(value * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, reduce]);
  return <>{reduce ? value : shown}</>;
}

const ERROR_LINES = [
  "ERR_STACK_INFECTED",
  "0xDEADBEEF  memory access violation",
  "virus.exe found in /src/skills",
  "segmentation fault (core dumped)",
  "restoring last good build",
];

/* full-screen "you sliced a virus" moment, on top of everything for one second */
function VirusError({ reduce }) {
  return createPortal(
    <div
      role="alert"
      className="fixed inset-0 z-[200] grid place-items-center overflow-hidden"
      style={{ background: reduce ? "#8c281e" : "#96261c" }}
    >
      <style>{`
        @keyframes vx-flash { 0%,100% { background: #96261c } 30% { background: #c84a3a } 60% { background: #6e1610 } }
        @keyframes vx-jitter { 0% { transform: translate(0,0) skewX(0) } 20% { transform: translate(-6px,3px) skewX(-6deg) } 40% { transform: translate(5px,-2px) skewX(4deg) } 60% { transform: translate(-3px,-3px) } 80% { transform: translate(4px,2px) skewX(-3deg) } 100% { transform: translate(0,0) } }
        @keyframes vx-bars { from { transform: translateY(-100%) } to { transform: translateY(100%) } }
        @keyframes vx-type { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) } }
        .vx-bg { animation: vx-flash 0.24s steps(3) infinite }
        .vx-big { animation: vx-jitter 0.12s steps(2) infinite; text-shadow: 4px 0 #ff2d2d, -4px 0 #35d7ff }
        .vx-bar { animation: vx-bars 0.5s linear infinite }
        .vx-line { animation: vx-type 0.22s steps(14) both }
      `}</style>
      {!reduce && <div aria-hidden className="vx-bg absolute inset-0" />}
      {!reduce && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.5) 0 2px, transparent 2px 5px)" }}
          />
          <div aria-hidden className="vx-bar pointer-events-none absolute inset-x-0 top-0 h-1/4 bg-white/10" />
        </>
      )}
      <div className="relative px-6 text-center text-white">
        <p className={`font-display text-[22vw] font-black leading-none md:text-[12vw] ${reduce ? "" : "vx-big"}`}>
          ERROR
        </p>
        <p className="mt-3 text-lg font-semibold uppercase tracking-[0.3em] md:text-2xl">Virus detected</p>
        <ul aria-hidden className="mx-auto mt-6 max-w-md space-y-1 text-left font-mono text-xs text-white/90 md:text-sm">
          {ERROR_LINES.map((l, i) => (
            <li key={l} className={reduce ? "" : "vx-line"} style={reduce ? undefined : { animationDelay: `${i * 0.08}s` }}>
              &gt; {l}
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body
  );
}

const EMPTY_HUD = { score: 0, combo: 0, lives: LIVES, level: 1 };

const roundBtn =
  "grid size-11 place-items-center rounded-full border border-white/20 text-white/80 transition hover:bg-lime hover:text-black";

export default function Play() {
  const reduce = useReducedMotion();
  const boardRef = useRef(null);
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const statusRef = useRef("idle");
  const timerRef = useRef(0);
  /* one sound engine for the life of the section */
  const [sfx] = useState(createSound);
  const [soundOn, setSoundOn] = useState(readSoundOn);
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
    const finish = ({ score, level, sliced, reason }) => {
      const newBest = score > readBest();
      if (newBest) {
        saveBest(score);
        setBest(score);
      }
      const list = Object.entries(sliced).sort((a, b) => b[1] - a[1]);
      setResult({ score, newBest, level, list, reason });
      statusRef.current = "over";
      setStatusState("over");
      setSaid(
        `${reason === "virus" ? "You sliced a virus." : "Out of lives."} Game over. You scored ${score} points${
          newBest ? ", a new best" : ""
        }.`
      );
    };
    const sound = sfx;
    const game = createGame(canvas, {
      reduce,
      sound,
      onHud: setHud,
      onOver: finish,
      onVirus: (r) => {
        statusRef.current = "virus";
        setStatusState("virus");
        setSaid("Virus detected.");
        sound.error();
        timerRef.current = setTimeout(() => {
          game.clear();
          finish({ ...r, reason: "virus" });
        }, ERROR_MS);
      },
    });
    gameRef.current = game;
    const ro = new ResizeObserver(() => game.resize());
    ro.observe(canvas);
    return () => {
      clearTimeout(timerRef.current);
      ro.disconnect();
      game.destroy();
      sound.stopVoice();
    };
  }, [reduce, sfx]);

  useEffect(() => () => sfx.close(), [sfx]);

  /* pause when the board scrolls away or the tab is hidden */
  useEffect(() => {
    const pause = () => {
      if (statusRef.current === "running" && gameRef.current?.pause()) {
        statusRef.current = "paused";
        setStatusState("paused");
        setSaid("Game paused.");
      }
      sfx.stopVoice();
    };
    const io = new IntersectionObserver(([e]) => !e.isIntersecting && pause(), { threshold: 0.25 });
    io.observe(boardRef.current);
    const onHide = () => document.hidden && pause();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [sfx]);

  const start = () => {
    sfx.resume();
    sfx.stopVoice();
    setResult(null);
    setSaid("Game started.");
    setStatus("running");
    gameRef.current.start();
    boardRef.current.focus({ preventScroll: true });
  };

  const togglePause = () => {
    if (statusRef.current === "running") {
      gameRef.current.pause();
      sfx.stopVoice();
      setStatus("paused");
      setSaid("Game paused.");
    } else if (statusRef.current === "paused") {
      sfx.resume();
      setStatus("running");
      setSaid("Game resumed.");
      gameRef.current.resume();
      boardRef.current.focus({ preventScroll: true });
    }
  };

  const toggleSound = () => {
    const next = !sfx.isOn();
    sfx.setOn(next);
    setSoundOn(next);
  };

  const point = (e, fresh) => {
    if (statusRef.current !== "running") return;
    const r = canvasRef.current.getBoundingClientRect();
    gameRef.current.addPoint(e.clientX - r.left, e.clientY - r.top, fresh);
  };

  const onDown = (e) => {
    if (statusRef.current !== "running") return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    point(e, true);
  };

  /* touch and pen slice while pressed; a mouse slices as it moves */
  const onMove = (e) => {
    if (e.pointerType !== "mouse" && e.buttons === 0) return;
    point(e, false);
  };

  const onUp = () => gameRef.current?.endStroke();

  const onKey = (e, down) => {
    const k = e.key;
    const dir = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" }[k];
    if (statusRef.current === "running" && dir) {
      e.preventDefault();
      gameRef.current.keys[dir] = down;
      return;
    }
    if (statusRef.current === "running" && k === " ") {
      e.preventDefault();
      gameRef.current.keys.slice = down;
      if (!down) gameRef.current.endStroke();
      return;
    }
    if (!down) return;
    if (k === "p" || k === "P" || (k === "Escape" && statusRef.current === "running")) {
      togglePause();
    } else if ((k === " " || k === "Enter") && e.target === boardRef.current) {
      e.preventDefault();
      if (statusRef.current === "paused") togglePause();
      else if (statusRef.current === "idle" || statusRef.current === "over") start();
    }
  };

  const playing = status === "running";
  const inRound = status === "running" || status === "paused";
  const showPanel = status === "idle" || status === "paused" || status === "over";

  return (
    <section id="play" className="mt-28 md:mt-44">
      <div className="px-gutter">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <h2 className="font-display text-[14vw] font-black uppercase leading-none md:text-[min(6vw,9.6rem)]">
            <span className="silver-text">Take a</span>{" "}
            <span className="font-serif font-normal normal-case italic text-white/80">break</span>
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-white/60">
            A small game I built for this site. The tools I work with are tossed
            up like fruit. Slice them before they drop, and never slice a virus.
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
              <button
                type="button"
                onClick={toggleSound}
                aria-pressed={!soundOn}
                aria-label={soundOn ? "Mute sounds" : "Turn sounds on"}
                className={roundBtn}
              >
                {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              {inRound && (
                <button
                  type="button"
                  onClick={togglePause}
                  aria-label={playing ? "Pause game" : "Resume game"}
                  className={roundBtn}
                >
                  {playing ? <Pause size={16} /> : <PlayIcon size={16} />}
                </button>
              )}
            </div>
          </div>

          <div
            ref={boardRef}
            tabIndex={0}
            role="group"
            aria-label="Stack Slicer game board"
            aria-describedby="play-help"
            onKeyDown={(e) => onKey(e, true)}
            onKeyUp={(e) => onKey(e, false)}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onPointerLeave={onUp}
            className={`relative aspect-[4/5] max-h-[78svh] w-full select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lime/70 sm:aspect-[16/10] lg:aspect-[16/7] short:aspect-auto short:h-[85svh] ${
              playing ? "touch-none cursor-crosshair" : "touch-pan-y"
            }`}
          >
            <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />

            {showPanel && (
              <div className="absolute inset-0 grid place-items-center overflow-y-auto bg-black/55 p-5 text-center backdrop-blur-[2px]">
                <div className="max-w-md">
                  {status === "idle" && (
                    <>
                      <p className="font-display text-3xl font-black uppercase md:text-5xl">
                        <span className="silver-text">Stack</span>{" "}
                        <span className="font-serif font-normal normal-case italic text-white/80">slicer</span>
                      </p>
                      <ul className="mx-auto mt-4 max-w-xs list-disc space-y-1.5 pl-4 text-left text-sm text-white/80 short:hidden">
                        <li>Swipe across the tech to slice it before it drops.</li>
                        <li>Slice 3 or more in one swipe for a bonus.</li>
                        <li>Every tech that drops costs a life. You have 3.</li>
                        <li>Never slice a virus. It crashes the whole round.</li>
                      </ul>
                    </>
                  )}
                  {status === "paused" && (
                    <p className="font-serif text-3xl italic text-white/90 md:text-4xl">Paused</p>
                  )}
                  {status === "over" && result && (
                    <>
                      <p className="font-serif text-2xl italic text-white/80 md:text-3xl">
                        {result.reason === "virus" ? "You sliced a virus" : "Out of lives"}
                      </p>
                      <p className="mt-1 font-display text-6xl font-black tabular-nums md:text-8xl">
                        <span className="silver-text">
                          <CountUp key={result.score + result.level} value={result.score} reduce={reduce} />
                        </span>
                      </p>
                      <p className="mt-2 text-sm text-white/75">
                        {result.newBest ? "New best score!" : `Best: ${best}`} · reached level {result.level}
                      </p>
                      {result.list.length > 0 && (
                        <ul
                          aria-label="Tech you sliced"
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
          Swipe with your finger or move your mouse across the tech. With a keyboard, move the blade with the arrow keys
          and hold Space to slice. Press P to pause.
        </p>
        <p className="sr-only" aria-live="polite">
          {said}
        </p>
      </div>

      {status === "virus" && <VirusError reduce={reduce} />}
    </section>
  );
}
