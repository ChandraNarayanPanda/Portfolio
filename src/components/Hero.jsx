import { ArrowDown, Download } from "lucide-react";

const HERO_SRC = "/images/hero-suit.webp";

function Actions() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 md:justify-end">
      <a href="#projects" className="btn btn-primary">
        See my work <ArrowDown size={16} />
      </a>
      <a href="/resume.pdf" download className="btn btn-soft">
        <Download size={16} /> Resume
      </a>
    </div>
  );
}

export default function Hero() {
  return (
    <section id="home" className="hero relative h-svh min-h-[560px] overflow-hidden">
      {/* name + who I am (no z-index here, so the name can sit behind the photo) */}
      <div className="absolute inset-x-0 top-[13%] md:top-[24%]">
        <p className="rise relative z-30 flex items-center justify-center gap-2 text-sm text-white/75">
          <span aria-hidden className="size-2 rounded-full bg-[#9fd49b]" />
          Open to entry-level roles
        </p>

        <h1 className="rise relative z-10 mt-3 select-none text-center whitespace-nowrap font-display text-[16vw] font-black uppercase leading-[0.85] tracking-[-0.03em] text-cream md:text-[15vw]">
          <span className="sr-only">Chandra Narayan Panda, web developer and AI/ML student</span>
          <span aria-hidden>Chandra</span>
        </h1>

        <div className="rise-late relative z-30 mt-4 flex flex-col items-center gap-4 px-edge md:flex-row md:items-start md:justify-between">
          <p className="text-center md:max-w-[28vw] md:text-left">
            <span className="block text-lg font-semibold leading-snug text-white md:text-2xl short:text-base">
              Web developer and AI/ML student
            </span>
            <span className="mt-1 block text-sm text-white/70 md:text-base short:hidden">
              Final-year B.Tech CSE, Bhubaneswar
            </span>
          </p>

          {/* computer: buttons stay in this row */}
          <div className="hidden md:block">
            <Actions />
          </div>
        </div>
      </div>

      {/* photo */}
      <div className="hero-photo absolute left-1/2 z-20 -translate-x-1/2">
        <img
          src={HERO_SRC}
          alt="Chandra Narayan Panda in a black suit"
          width="1024"
          height="1053"
          fetchPriority="high"
          className="rise block h-auto w-full"
        />
      </div>

      {/* soft fade into the page at the bottom edge */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[25] h-[22vh] bg-gradient-to-t from-surface via-surface/85 to-transparent"
      />

      {/* phone: buttons at the bottom, clear of the photo */}
      <div className="rise-late absolute inset-x-0 bottom-[max(4svh,env(safe-area-inset-bottom,0px))] z-30 flex justify-center px-edge md:hidden">
        <Actions />
      </div>
    </section>
  );
}
