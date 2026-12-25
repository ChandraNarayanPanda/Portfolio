import { skillRows } from "../data/content";

const skills = [...new Set(skillRows.flat())];

/* the tools I use, as one calm row of pressed-in chips (no endless scroll) */
export default function Marquee() {
  return (
    <section aria-labelledby="tools-title" className="mt-20 px-gutter md:mt-28">
      <p id="tools-title" className="text-sm text-white/60">
        Tools I work with
      </p>
      <ul className="mt-4 flex flex-wrap gap-2.5">
        {skills.map((s) => (
          <li key={s} className="chip px-3 py-1.5 text-[13px]">
            {s}
          </li>
        ))}
      </ul>
    </section>
  );
}
