/* One heading style for every section: a sentence-case title in the display
   face, a short line saying what the section holds, and room for an action. */
export default function SectionHeading({ title, intro, children }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-x-12 md:gap-y-6">
      <div className="max-w-3xl">
        <h2 className="font-display text-[2.5rem] font-extrabold leading-[1.02] tracking-[-0.02em] text-white sm:text-5xl lg:text-7xl">
          {title}
        </h2>
        {intro && (
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/70 md:text-lg">
            {intro}
          </p>
        )}
      </div>
      {children && <div className="max-w-full">{children}</div>}
    </div>
  );
}
