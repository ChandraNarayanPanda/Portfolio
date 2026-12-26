import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

/* A small precise pointer for mouse users: a dot that sits exactly on the
   pointer and a ring that follows it on a soft spring. Over links it grows,
   over anything marked data-cursor="select" (the hero letters) it becomes a
   type-tool selection box with corner handles and live coordinates.
   Touch screens get nothing at all. */

const FINE_POINTER = "(hover: hover) and (pointer: fine)";

const subscribeFine = (cb) => {
  const mq = window.matchMedia(FINE_POINTER);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const getFine = () => window.matchMedia(FINE_POINTER).matches;
const getFineServer = () => false;

const GAME = "#play [role=group]";
const TEXT_FIELD =
  'input:not([type=submit]):not([type=button]):not([type=reset]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=image]), textarea, select, [contenteditable]:not([contenteditable="false"])';
const SELECT = '[data-cursor="select"]';
const LINK = 'a[href], button, [role="button"], input[type="submit"], summary, label[for]';

function kindOf(target) {
  const el = target instanceof Element ? target : null;
  if (!el) return "default";
  if (el.closest(GAME)) return "hidden";
  if (el.closest(TEXT_FIELD)) return "hidden";
  if (el.closest(SELECT)) return "select";
  if (el.closest(LINK)) return "link";
  return "default";
}

const SPRING = { stiffness: 350, damping: 30, mass: 0.6 };

export default function CustomCursor() {
  const fine = useSyncExternalStore(subscribeFine, getFine, getFineServer);
  return fine ? <Cursor /> : null;
}

function Cursor() {
  const reduce = useReducedMotion();
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, SPRING);
  const sy = useSpring(y, SPRING);

  const [kind, setKind] = useState("default");
  const kindRef = useRef("default");
  const rootRef = useRef(null);
  const labelRef = useRef(null);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("has-custom-cursor");

    const root = rootRef.current;
    const last = { x: -100, y: -100 };

    const setKindIfChanged = (next) => {
      if (next === kindRef.current) return;
      kindRef.current = next;
      setKind(next);
    };

    const writeLabel = () => {
      if (labelRef.current) {
        labelRef.current.textContent = `x ${Math.round(last.x)}  y ${Math.round(last.y)}`;
      }
    };

    const onMove = (e) => {
      if (e.pointerType === "touch") return;
      last.x = e.clientX;
      last.y = e.clientY;
      x.set(e.clientX);
      y.set(e.clientY);
      if (root) root.dataset.visible = "true";
      setKindIfChanged(kindOf(e.target));
      if (kindRef.current === "select") writeLabel();
    };

    /* scrolling moves the page under a still pointer */
    const onScroll = () => {
      if (last.x < 0) return;
      setKindIfChanged(kindOf(document.elementFromPoint(last.x, last.y)));
      if (kindRef.current === "select") writeLabel();
    };

    const onDown = (e) => {
      if (e.pointerType !== "touch" && root) root.dataset.down = "true";
    };
    const onUp = () => {
      if (root) root.dataset.down = "false";
    };
    const onLeave = () => {
      if (root) root.dataset.visible = "false";
    };
    const onEnter = () => {
      if (root && last.x >= 0) root.dataset.visible = "true";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    window.addEventListener("blur", onUp);
    window.addEventListener("scroll", onScroll, { passive: true });
    html.addEventListener("mouseleave", onLeave);
    html.addEventListener("mouseenter", onEnter);

    return () => {
      html.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onUp);
      window.removeEventListener("scroll", onScroll);
      html.removeEventListener("mouseleave", onLeave);
      html.removeEventListener("mouseenter", onEnter);
    };
  }, [x, y]);

  return (
    <div
      ref={rootRef}
      className="cc-root"
      data-kind={kind}
      data-visible="false"
      data-down="false"
      aria-hidden="true"
    >
      <style>{CURSOR_CSS}</style>
      <motion.div className="cc-pos" style={{ x: reduce ? x : sx, y: reduce ? y : sy }}>
        <div className="cc-ring">
          <span className="cc-handle cc-tl" />
          <span className="cc-handle cc-tr" />
          <span className="cc-handle cc-bl" />
          <span className="cc-handle cc-br" />
          <span ref={labelRef} className="cc-label" />
        </div>
      </motion.div>
      <motion.div className="cc-pos" style={{ x, y }}>
        <div className="cc-dot" />
      </motion.div>
    </div>
  );
}

const NATIVE_TEXT =
  'input:not([type=submit]):not([type=button]):not([type=reset]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=image]), textarea, [contenteditable]:not([contenteditable="false"])';

const CURSOR_CSS = `
html.has-custom-cursor,
html.has-custom-cursor *:not(${NATIVE_TEXT}, select, [contenteditable]:not([contenteditable="false"]) *, ${GAME}, ${GAME} *) {
  cursor: none !important;
}
html.has-custom-cursor :is(${NATIVE_TEXT}) { cursor: text !important; }
html.has-custom-cursor select { cursor: auto !important; }
/* the game board would otherwise inherit "none"; kept in the base layer at
   zero specificity so the game's own cursor utility (crosshair) still wins */
@layer base {
  :where(html.has-custom-cursor) :where(${GAME}) { cursor: auto; }
}

.cc-root {
  --cc-dot: #eef0e7;
  --cc-ring: rgba(199,203,184,.6);
  --cc-fill: rgba(199,203,184,.12);
  --cc-box: rgba(199,203,184,.9);
  --cc-handle-bg: #0f1f17;
  --cc-label: #c7cbb8;
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  pointer-events: none;
  opacity: 1;
  transition: opacity .2s ease;
}
:root[data-theme="light"] .cc-root {
  --cc-dot: #0f1f17;
  --cc-ring: rgba(15,31,23,.5);
  --cc-fill: rgba(15,31,23,.08);
  --cc-box: rgba(15,31,23,.75);
  --cc-handle-bg: #eef0e7;
  --cc-label: #3d4337;
}
.cc-root[data-visible="false"],
.cc-root[data-kind="hidden"] { opacity: 0; }

.cc-pos {
  position: fixed;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  pointer-events: none;
  will-change: transform;
}

.cc-dot {
  position: absolute;
  left: 0;
  top: 0;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--cc-dot);
  transform: translate(-50%, -50%);
  transition: transform .2s ease, background-color .3s ease;
}
.cc-root[data-kind="link"] .cc-dot { transform: translate(-50%, -50%) scale(.5); }
.cc-root[data-kind="select"] .cc-dot { transform: translate(-50%, -50%) scale(.67); }

.cc-ring {
  position: absolute;
  left: 0;
  top: 0;
  box-sizing: border-box;
  width: 32px;
  height: 32px;
  border: 1px solid var(--cc-ring);
  border-radius: 50%;
  background: transparent;
  transform: translate(-50%, -50%) scale(1);
  transition:
    width .25s cubic-bezier(.2,.8,.2,1),
    height .25s cubic-bezier(.2,.8,.2,1),
    border-radius .25s cubic-bezier(.2,.8,.2,1),
    background-color .25s ease,
    border-color .25s ease,
    transform .15s ease;
}
.cc-root[data-kind="link"] .cc-ring {
  width: 54px;
  height: 54px;
  background: var(--cc-fill);
}
.cc-root[data-kind="select"] .cc-ring {
  width: 44px;
  height: 44px;
  border-radius: 2px;
  border-color: var(--cc-box);
}
.cc-root[data-down="true"] .cc-ring { transform: translate(-50%, -50%) scale(.85); }

.cc-handle {
  position: absolute;
  box-sizing: border-box;
  width: 5px;
  height: 5px;
  border: 1px solid var(--cc-box);
  background: var(--cc-handle-bg);
  opacity: 0;
  transition: opacity .15s ease;
}
.cc-tl { left: -3px; top: -3px; }
.cc-tr { right: -3px; top: -3px; }
.cc-bl { left: -3px; bottom: -3px; }
.cc-br { right: -3px; bottom: -3px; }

.cc-label {
  position: absolute;
  left: 50%;
  top: calc(100% + 7px);
  transform: translateX(-50%);
  font-family: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  font-size: 10px;
  line-height: 1;
  letter-spacing: .05em;
  white-space: pre;
  color: var(--cc-label);
  opacity: 0;
  transition: opacity .15s ease;
}
.cc-root[data-kind="select"] .cc-handle,
.cc-root[data-kind="select"] .cc-label { opacity: 1; }

@media (prefers-reduced-motion: reduce) {
  .cc-dot, .cc-ring, .cc-handle, .cc-label { transition: none; }
}
`;
