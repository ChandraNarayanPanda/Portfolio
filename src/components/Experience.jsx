import { useCallback, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { experience } from "../data/content";
import CertLightbox from "./CertLightbox";
import SectionHeading from "./SectionHeading";

export default function Experience() {
  const reduce = useReducedMotion();
  const listRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: listRef,
    offset: ["start 0.75", "end 0.6"],
  });
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });

  const [open, setOpen] = useState(null);
  const close = useCallback(() => setOpen(null), []);

  return (
    <section id="experience" className="mt-24 px-gutter md:mt-36">
      <SectionHeading
        title="Experience"
        intro="Training and practical simulations where I applied what I learned."
      />

      <ol ref={listRef} className="relative mt-12 md:mt-16">
        <div
          aria-hidden
          className="absolute bottom-2 left-[11px] top-2 w-px bg-white/15 md:left-[150px]"
        />
        <motion.div
          aria-hidden
          style={{ scaleY: reduce ? 1 : fill }}
          className="absolute bottom-2 left-[11px] top-2 w-px origin-top bg-lime md:left-[150px]"
        />

        {experience.map((e) => (
          <li
            key={e.role + e.period}
            className="relative pb-14 pl-10 last:pb-0 md:grid md:grid-cols-[150px_minmax(0,1fr)] md:pl-0"
          >
            <span
              aria-hidden
              className="absolute left-[6px] top-1.5 size-3 rounded-full bg-lime ring-4 ring-surface md:left-[144px]"
            />

            <div className="mb-3 md:mb-0 md:pr-8 md:text-right">
              <p className="text-sm font-medium text-white/75">
                {e.period}
              </p>
            </div>

            <div className="neu rounded-3xl p-5 md:ml-10 md:p-8">
              <span className="chip">{e.type}</span>

              <h3 className="mt-4 font-display text-2xl font-extrabold leading-[1.1] tracking-[-0.01em] text-white md:text-3xl">
                {e.role}
              </h3>
              <p className="mt-2 text-[15px] text-white/70">
                {e.org}
                {e.platform ? ` · ${e.platform}` : ""}
              </p>

              <ul className="mt-5 space-y-2 text-[15px] leading-relaxed text-white/75">
                {e.points.map((p) => (
                  <li key={p} className="flex max-w-5xl gap-3">
                    <span
                      aria-hidden
                      className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-white/40"
                    />
                    {p}
                  </li>
                ))}
              </ul>

              {e.skills.length > 0 && (
                <ul className="mt-5 flex flex-wrap gap-2" aria-label="Skills used">
                  {e.skills.map((s) => (
                    <li key={s} className="chip">
                      {s}
                    </li>
                  ))}
                </ul>
              )}

                            {e.docs && e.docs.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-4">
                  {e.docs.map((d) => (
                    <button
                      key={d.image}
                      type="button"
                      onClick={() => setOpen({ image: d.image, title: d.title })}
                      className="btn btn-soft"
                    >
                      {d.label} <ArrowUpRight size={16} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>

      <AnimatePresence>
        {open && <CertLightbox item={open} onClose={close} />}
      </AnimatePresence>
    </section>
  );
}