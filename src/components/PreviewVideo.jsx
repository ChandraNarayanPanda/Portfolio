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
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
          started ? "opacity-100" : "opacity-0"
        }`}
      />
      {started && (
        <button
          type="button"
          onClick={() => setStopped((s) => !s)}
          aria-label={`${stopped ? "Play" : "Pause"} ${title} preview`}
          className="btn-icon absolute bottom-3 left-3 z-10 !size-11"
        >
          {stopped ? <Play size={14} /> : <Pause size={14} />}
        </button>
      )}
    </>
  );
}
