import { useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { introText } from "../data/content";
import AboutReveal from "./AboutReveal";

const ease = [0.22, 1, 0.36, 1];

const words = introText
  .split(/(\*\*[^*]+\*\*)/)
  .filter(Boolean)
  .flatMap((part) => {
    const bold = part.startsWith("**");
    const clean = bold ? part.slice(2, -2) : part;
    return clean
      .split(" ")
      .filter(Boolean)
      .map((w) => ({ w, bold }));
  });

/* the same words as plain text, for screen readers */
const plain = words.map((x) => x.w).join(" ");

const facts = [
  { label: "Education", value: "B.Tech CSE, final year" },
  { label: "College", value: "Gandhi Engineering College" },
  { label: "Build with", value: "React, Flask, FastAPI, Scikit-learn" },
  { label: "Looking for", value: "Entry-level Web Developer or AI/ML role" },
];

function Word({ children, bold, progress, range }) {
  const opacity = useTransform(progress, range, [0.15, 1]);
  return (
    <motion.span
      aria-hidden
      style={{ opacity }}
      className={`mr-[0.28em] inline-block ${bold ? "font-semibold text-white" : ""}`}
    >
      {children}
    </motion.span>
  );
}

const paraClass = "max-w-[85rem] text-base leading-relaxed text-white/80 md:text-lg";

function RevealText() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.9", "end 0.5"],
  });
  return (
    <p ref={ref} className={paraClass}>
      <span className="sr-only">{plain}</span>
      {words.map((item, i) => (
        <Word
          key={i}
          bold={item.bold}
          progress={scrollYProgress}
          range={[i / words.length, Math.min(1, (i + 4) / words.length)]}
        >
          {item.w}
        </Word>
      ))}
    </p>
  );
}

function PlainText() {
  return (
    <p className={paraClass}>
      <span className="sr-only">{plain}</span>
      {words.map((item, i) => (
        <span
          key={i}
          aria-hidden
          className={`mr-[0.28em] inline-block ${item.bold ? "font-semibold text-white" : ""}`}
        >
          {item.w}
        </span>
      ))}
    </p>
  );
}

/* the portrait: standing in the painted night sky of the About opening */
function Portrait({ reduce }) {
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  /* the picture drifts a little slower than the page */
  const y = useTransform(scrollYProgress, [0, 1], ["-4%", "4%"]);

  return (
    <motion.div
      ref={ref}
      initial={reduce ? false : { opacity: 0, y: 40, clipPath: "inset(12% 12% 12% 12% round 1.5rem)" }}
      whileInView={{ opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0% round 1.5rem)" }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 1.1, ease }}
      className="relative mx-auto w-full max-w-[340px] overflow-hidden rounded-3xl border border-white/10 bg-[#050b07] md:mx-0 md:max-w-none"
    >
      {failed ? (
        <div className="grid aspect-[4/5] w-full place-items-center p-6 text-center text-sm text-white/60">
          Photo not found. Check the file name in public/images.
        </div>
      ) : (
        <motion.img
          src="/images/about-portrait.webp"
          srcSet="/images/about-portrait-480.webp 480w, /images/about-portrait-800.webp 800w, /images/about-portrait.webp 1200w"
          sizes="(min-width: 768px) 380px, 340px"
          decoding="async"
          alt="Portrait of Chandra Narayan Panda"
          width="1200"
          height="1500"
          loading="lazy"
          onError={() => setFailed(true)}
          style={reduce ? undefined : { y, scale: 1.1 }}
          className="block h-auto w-full"
        />
      )}
    </motion.div>
  );
}

export default function Intro() {
  const reduce = useReducedMotion();

  return (
    <section id="about" className="relative mt-24 overflow-x-clip px-gutter md:mt-36">
      {/* the opening: a portal, a painted sky, ABOUT / ME parting, a spotlit room */}
      <AboutReveal />

      <div id="about-story" className="mt-10 grid scroll-mt-24 items-center gap-10 md:mt-16 md:grid-cols-[minmax(0,380px)_minmax(0,1fr)] md:gap-16">
        <Portrait reduce={reduce} />

        {/* Name + intro text, on the right */}
        <div className="min-w-0">
          <p className="text-sm uppercase tracking-[0.25em] text-white/50">Hello, I'm</p>

          <motion.div initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.5 }}>
            <motion.h3
              variants={{
                hidden: reduce ? { clipPath: "inset(0 0% 0 0)" } : { clipPath: "inset(0 100% 0 0)" },
                show: {
                  clipPath: "inset(0 0% 0 0)",
                  transition: { duration: 1.6, ease: "easeInOut" },
                },
              }}
              className="mt-2 text-balance py-3 font-hand text-[15vw] font-semibold leading-[1.05] text-cream md:text-[min(5.6vw,9rem)]"
            >
              Chandra Narayan Panda
            </motion.h3>
          </motion.div>

          <svg aria-hidden viewBox="0 0 300 12" preserveAspectRatio="none" className="mt-1 h-3 w-48 md:w-72">
            <motion.path
              d="M2 8 C 60 2, 120 11, 180 5 S 270 6, 298 4"
              fill="none"
              stroke="rgba(199,203,184,0.4)"
              strokeWidth="2"
              strokeLinecap="round"
              initial={reduce ? false : { pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 1, ease: "easeInOut", delay: 1.4 }}
            />
          </svg>

          <p className="mt-4 font-serif text-xl italic text-white/60 md:text-2xl">
            Aspiring Web Developer | AI/ML Enthusiast
          </p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.9, ease }}
            className="mt-8 border-t border-white/10 pt-6"
          >
            {reduce ? <PlainText /> : <RevealText />}
          </motion.div>
        </div>
      </div>

      <ul className="mt-14 grid gap-6 border-t border-white/10 pt-8 sm:grid-cols-2 md:grid-cols-4">
        {facts.map((f) => (
          <li key={f.label}>
            <span className="block text-xs uppercase tracking-wider text-white/50">{f.label}</span>
            <span className="mt-2 block text-sm text-white/80">{f.value}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
