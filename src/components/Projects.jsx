import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { projects, githubProfile } from "../data/content";
import PreviewVideo from "./PreviewVideo";
import SectionHeading from "./SectionHeading";

/* a raised frame around the picture; the picture itself stays still */
function Frame({ children, badge }) {
  return (
    <div className="neu relative rounded-3xl p-2">
      <div className="relative overflow-hidden rounded-2xl bg-pine">{children}</div>
      {badge && (
        <span className="absolute bottom-4 left-4 rounded-md bg-black/75 px-2 py-1 text-[11px] text-white/80">
          {badge}
        </span>
      )}
    </div>
  );
}

function Thumb({ project }) {
  if (!project.image) {
    return (
      <Frame>
        <div
          aria-hidden
          className="grid aspect-video place-items-center"
        >
          <span className="font-display text-[30vw] font-black leading-none text-white/20 md:text-[10vw]">
            {project.title[0]}
          </span>
        </div>
      </Frame>
    );
  }
  return (
    <Frame badge={project.realShot ? null : "Preview artwork"}>
      <img
        src={project.image}
        srcSet={`${project.image.replace(".webp", "-800.webp")} 800w, ${project.image} 1376w`}
        sizes="(min-width: 768px) 46vw, 94vw"
        decoding="async"
        alt={project.alt}
        width="1000"
        height="558"
        loading="lazy"
        className="aspect-video w-full object-cover"
      />
      {project.video && <PreviewVideo src={project.video} title={project.title} />}
    </Frame>
  );
}

function Card({ project, index }) {
  const flip = index % 2 === 1;
  const hasLinks = project.live || project.github;

  return (
    <article className="grid items-center gap-6 md:grid-cols-2 md:gap-16">
      <div className={flip ? "md:order-2" : "md:order-1"}>
        <Thumb project={project} />
      </div>

      <div className={flip ? "md:order-1" : "md:order-2"}>
        <p className="text-sm tabular-nums text-white/60">
          {String(index + 1).padStart(2, "0")}
        </p>
        <h3 className="mt-1 [overflow-wrap:anywhere] font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.01em] text-white md:text-4xl">
          {project.title}
        </h3>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-white/70 md:text-base">
          {project.description}
        </p>

        {project.tech.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Technologies used">
            {project.tech.map((t) => (
              <li key={t} className="chip">
                {t}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-4">
          {project.live && (
            <a
              href={project.live}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              Live demo <ArrowUpRight size={16} />
            </a>
          )}
          {project.github && (
            <a
              href={project.github}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-soft"
            >
              GitHub <ArrowUpRight size={16} />
            </a>
          )}
          {!hasLinks && (
            <span className="chip">
              Links coming soon
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

const labels = { web: "Web", ai: "AI / ML" };

export default function Projects() {
  const [filter, setFilter] = useState("all");

  // only projects that are not switched off
  const shown = projects.filter((p) => p.published !== false);

  // filter tabs appear only when there is more than one type of project
  const cats = [...new Set(shown.map((p) => p.category).filter(Boolean))];
  const showFilters = cats.length > 1;
  const filters = [
    { id: "all", label: "All" },
    ...cats.map((c) => ({ id: c, label: labels[c] || c })),
  ];
  const visible = showFilters
    ? shown.filter((p) => filter === "all" || p.category === filter)
    : shown;

  return (
    <section id="projects" className="mt-24 md:mt-36">
      <div className="px-gutter">
        <SectionHeading
          title="Selected projects"
          intro="Things I have built and published, each with a live demo and its source code."
        >
          <a
            href={githubProfile}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-soft"
          >
            All on GitHub <ArrowUpRight size={16} />
          </a>
        </SectionHeading>

        {showFilters && (
          <div
            className="mt-12 flex flex-wrap gap-3"
            role="tablist"
            aria-label="Filter projects"
          >
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`btn ${filter === f.id ? "neu-in text-white" : "btn-soft"}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        <div
          className={`flex flex-col gap-20 md:gap-32 ${
            showFilters ? "mt-12 md:mt-16" : "mt-16 md:mt-24"
          }`}
        >
          {visible.map((p, i) => (
            <Card key={p.title} project={p} index={i} />
          ))}
        </div>

        <div className="neu-in mt-20 rounded-3xl p-6 text-center md:mt-28 md:p-12">
          <p className="text-xl font-semibold text-white md:text-2xl">
            More projects are on the way
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-white/65">
            I add each project here once it is finished and published. Follow
            my GitHub to see new work first.
          </p>
          <a
            href={githubProfile}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-soft mt-6"
          >
            Follow on GitHub <ArrowUpRight size={16} />
          </a>
        </div>
      </div>
    </section>
  );
}