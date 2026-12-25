import { motion } from "framer-motion";
import { ArrowDownLeft, Download } from "lucide-react";
import WindLeaves from "./WindLeaves";
import useInkTheme from "../useInkTheme";

const ease = [0.22, 1, 0.36, 1];

const HERO_SRC = "/images/hero-suit.webp";

function Actions({ arrow, mobile }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      {arrow && (
        <a
          href="#projects"
          aria-label="View my projects"
          className="grid size-11 place-items-center rounded-full border border-white/25 transition hover:bg-lime hover:text-black"
        >
          <ArrowDownLeft size={16} />
        </a>
      )}
      <a
        href="#contact"
        className={`tap-text rounded-full border px-5 py-2.5 text-sm italic transition hover:bg-lime hover:text-black ${
          mobile
            ? "border-white/30 bg-black/50 text-white backdrop-blur"
            : "border-white/20 text-white/80"
        }`}
      >
        Contact
      </a>
      <a
        href="/resume.pdf"
        download
        className={`tap flex items-center gap-2 rounded-full px-5 py-2.5 text-sm transition hover:bg-white hover:text-black ${
          mobile
            ? "bg-lime font-medium text-black"
            : "border border-white/20 text-white/80 hover:bg-lime"
        }`}
      >
        <Download size={14} /> Resume
      </a>
    </div>
  );
}

export default function Hero({ ready }) {
  /* once the photo is in, the cream theme bleeds in like ink and back */
  useInkTheme(ready);

  return (
    <section
      id="home"
      className="hero relative h-svh min-h-[560px] overflow-hidden"
    >
      <div aria-hidden className="spotlight absolute inset-0" />

      {/* leaves blowing in the wind, between the name and the photo */}
      <motion.div
        aria-hidden
        initial={{ opacity: 0 }}
        animate={ready ? { opacity: 1 } : {}}
        transition={{ duration: 1.2, delay: 0.6 }}
        className="pointer-events-none absolute inset-0 z-[15]"
      >
        <WindLeaves active={ready} />
      </motion.div>

      {/* Headline + info row (no z-index here, so children layer against the photo) */}
      <div className="absolute inset-x-0 top-[15%] md:top-[30%]">
        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={ready ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 1, ease, delay: 0.1 }}
          className="silver-text relative z-10 select-none text-center font-display text-[15.5vw] font-black leading-none tracking-tight"
        >
          <span className="sr-only">
            Chandra Narayan Panda, Aspiring Web Developer and AI/ML Enthusiast,{" "}
          </span>
          PORTFOLIO
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={ready ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.9, ease, delay: 0.9 }}
          className="relative z-30 mt-3 flex flex-col items-center gap-4 px-edge md:flex-row md:items-start md:justify-between"
        >
          <p className="text-center text-lg leading-snug md:max-w-[27vw] md:text-left md:text-2xl short:text-lg">
            <span className="font-semibold">Aspiring Web</span>{" "}
            <span className="font-serif italic text-white/80">Developer</span>
            <span className="mt-1 block font-serif text-base italic text-lime md:text-xl short:text-base">
              AI/ML Enthusiast
            </span>
          </p>

          {/* computer: buttons stay in this row */}
          <div className="hidden md:block">
            <Actions arrow />
          </div>
        </motion.div>
      </div>

      {/* Hero photo */}
      <div className="hero-photo absolute left-1/2 z-20 -translate-x-1/2">
        <motion.div
          initial={{ y: "100%" }}
          animate={ready ? { y: 0 } : {}}
          transition={{ duration: 1.2, ease, delay: 0.3 }}
          className="relative"
        >
          <img
            src={HERO_SRC}
            alt="Chandra Narayan Panda in a black suit"
            width="1024"
            height="1053"
            fetchPriority="high"
            className="block h-auto w-full"
          />
        </motion.div>
      </div>

      {/* Soft fade at the bottom edge */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[25] h-[22vh] bg-gradient-to-t from-black via-black/80 to-transparent"
      />

      {/* phone: Contact and Resume at the bottom, clear of the photo */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={ready ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.9, ease, delay: 1.2 }}
        className="absolute inset-x-0 bottom-[max(4svh,env(safe-area-inset-bottom,0px))] z-30 flex justify-center px-edge md:hidden"
      >
        <Actions mobile />
      </motion.div>
    </section>
  );
}