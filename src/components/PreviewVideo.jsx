import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Pause, Play } from "lucide-react";

/* A short silent recording laid over a project's picture. It downloads only
   when the card is on screen, pauses when it leaves, and stays invisible if
   the browser will not play it, so the picture is always there as a fallback. */
export default function PreviewVideo({ src, title }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const [stopped, setStopped] = useState(false);
  const [started, setStarted] = useState(false);
  const skip = reduce || navigator.connection?.saveData;

  useEffect(() => {
    const video = ref.current;
    if (skip || !video) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !stopped) {
          /* set here, not in the markup: Safari can ignore preload="none" */
          if (!video.src) video.src = src;
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(video);
    return () => io.disconnect();
  }, [skip, stopped, src]);

  if (skip) return null;

  return (
    <>
      <video
        ref={ref}
        muted
        loop
        playsInline
        aria-hidden
        tabIndex={-1}
        onPlaying={() => setStarted(true)}
        className={`absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105 ${
          started ? "opacity-100" : "opacity-0"
        }`}
      />
      {started && (
        <button
          type="button"
          onClick={() => setStopped((s) => !s)}
          aria-label={`${stopped ? "Play" : "Pause"} ${title} preview`}
          className="absolute bottom-2 left-2 z-10 grid size-11 place-items-center rounded-full bg-black/60 text-white/80 transition hover:bg-lime hover:text-black"
        >
          {stopped ? <Play size={14} /> : <Pause size={14} />}
        </button>
      )}
    </>
  );
}
