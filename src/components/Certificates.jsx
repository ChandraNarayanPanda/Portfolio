import { useCallback, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { certificates } from "../data/content";
import CertLightbox from "./CertLightbox";
import SectionHeading from "./SectionHeading";

const issuers = [...new Set(certificates.map((c) => c.issuer))];

function Ticket({ cert, onOpen }) {
  const featured = cert.featured;

  return (
    <li
      className={`@container neu relative overflow-hidden rounded-3xl ${
        featured ? "md:col-span-2" : ""
      }`}
    >
      {/* side by side only when the ticket itself is wide enough for it */}
      <div
        className={`relative grid ${
          featured
            ? "@[560px]:grid-cols-[minmax(0,1fr)_13rem] @[800px]:grid-cols-[minmax(0,1fr)_18rem]"
            : "@[560px]:grid-cols-[minmax(0,1fr)_13rem]"
        }`}
      >
        {/* main part */}
        <div className="flex min-w-0 flex-col p-5 @[560px]:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-white/75">{cert.issuer}</span>
            <span className="chip">{cert.tag}</span>
          </div>

          <h3
            className={`mt-3 font-display font-extrabold leading-[1.1] tracking-[-0.01em] text-white ${
              featured ? "text-2xl @[800px]:text-4xl" : "text-2xl"
            }`}
          >
            {cert.short}
          </h3>
          <p className="mt-2 max-w-xl text-sm text-white/65">{cert.title}</p>

          {cert.skills.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Skills covered">
              {cert.skills.map((s) => (
                <li key={s} className="chip">
                  {s}
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            onClick={() => onOpen(cert)}
            aria-label={`View certificate: ${cert.title}`}
            className="btn btn-soft mt-auto w-fit"
            style={{ marginTop: "1.25rem" }}
          >
            View certificate <ArrowUpRight size={16} />
          </button>
        </div>

        {/* tear-off stub */}
        <div className="relative border-t border-dashed border-white/15 px-5 py-4 @[560px]:border-l @[560px]:border-t-0 @[560px]:p-5">

          <button
            type="button"
            onClick={() => onOpen(cert)}
            aria-label={`Open certificate: ${cert.title}`}
            className="neu-in hidden w-full overflow-hidden rounded-xl p-1.5 @[560px]:block"
          >
            <img
              src={cert.image}
              srcSet={`${cert.image.replace(".webp", "-640.webp")} 640w, ${cert.image} 1100w`}
              sizes="(min-width: 1280px) 250px, (min-width: 768px) 46vw, 94vw"
              decoding="async"
              alt=""
              loading="lazy"
              className="aspect-[16/10] w-full rounded-lg object-cover object-top"
            />
          </button>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 @[560px]:mt-4 @[560px]:block @[560px]:space-y-3">
            <div>
              <dt className="text-xs text-white/60">Issued</dt>
              <dd className="mt-1 text-sm text-white/85">{cert.date}</dd>
            </div>
            {cert.valid && (
              <div>
                <dt className="text-xs text-white/60">Validity</dt>
                <dd className="mt-1 text-sm text-white/85">{cert.valid}</dd>
              </div>
            )}
            {cert.id && (
              <div className="col-span-2">
                <dt className="text-xs text-white/60">Credential ID</dt>
                <dd className="mt-1 break-all font-mono text-[11px] text-white/70">
                  {cert.id}
                </dd>
              </div>
            )}
          </dl>

          {cert.verify && (
            <a
              href={cert.verify}
              target="_blank"
              rel="noopener noreferrer"
              className="tap mt-4 inline-flex items-center gap-1 text-sm text-white/80 underline-offset-4 transition-colors hover:text-white hover:underline"
            >
              Verify online <ArrowUpRight size={14} />
            </a>
          )}
        </div>
      </div>
    </li>
  );
}

export default function Certificates() {
  const [open, setOpen] = useState(null);
  const close = useCallback(() => setOpen(null), []);

  return (
    <section id="certificates" className="mt-24 px-gutter md:mt-36">
      <SectionHeading
        title="Certificates"
        intro={`${certificates.length} certificates in AI/ML, data and web development. Open any of them to see the full certificate.`}
      />
      <ul className="mt-5 flex flex-wrap gap-2" aria-label="Issued by">
        {issuers.map((i) => (
          <li key={i} className="chip">
            {i}
          </li>
        ))}
      </ul>

      <ul className="mt-10 grid gap-6 md:mt-14 md:grid-cols-2">
        {certificates.map((c) => (
          <Ticket key={c.title} cert={c} onOpen={setOpen} />
        ))}
      </ul>

      <AnimatePresence>
        {open && <CertLightbox item={open} onClose={close} />}
      </AnimatePresence>
    </section>
  );
}