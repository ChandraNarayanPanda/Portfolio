import { services } from "../data/content";
import SectionHeading from "./SectionHeading";

export default function Services() {
  return (
    <section id="services" className="mt-24 px-gutter md:mt-36">
      <SectionHeading
        title="What I can do"
        intro="The parts of a product I can build on my own, and the tools I use for each."
      />

      <ul className="mt-10 grid gap-5 sm:grid-cols-2 md:mt-14 lg:grid-cols-3 lg:gap-6">
        {services.map((s, i) => (
          <li key={s.title} className="neu rounded-2xl p-5 md:p-6">
            <span className="text-sm tabular-nums text-white/60">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-3 text-lg font-semibold text-white">{s.title}</h3>
            <p className="mt-1 text-sm text-white/65">{s.stack}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
