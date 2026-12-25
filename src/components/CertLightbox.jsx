import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import useScrollLock from "../useScrollLock";

const ease = [0.22, 1, 0.36, 1];

export default function CertLightbox({ item, onClose }) {
  const closeRef = useRef(null);

  useScrollLock(true);

  useEffect(() => {
    const opener = document.activeElement;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      /* the close button is the only control, so Tab stays on it */
      if (e.key === "Tab") {
        e.preventDefault();
        closeRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto overscroll-contain bg-black/85 px-4 py-16 backdrop-blur-md short:px-[max(4rem,env(safe-area-inset-right,0px),env(safe-area-inset-left,0px))] short:py-4"
    >
      <motion.div
        initial={{ scale: 0.94, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, y: 10 }}
        transition={{ duration: 0.35, ease }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close certificate"
          className="absolute -top-12 right-0 grid size-11 place-items-center rounded-full border border-white/25 bg-black/60 text-white transition hover:bg-lime hover:text-black short:-right-14 short:top-0"
        >
          <X size={18} />
        </button>
        <img
          src={item.image}
          alt={`Certificate: ${item.title}`}
          className="mx-auto max-h-[min(78svh,calc(100svh-10.5rem))] w-auto max-w-full rounded-lg border border-white/10 bg-white short:max-h-[calc(100svh-5rem)]"
        />
        <p className="mt-4 text-center short:mt-2 text-sm text-white/70">{item.title}</p>
      </motion.div>
    </motion.div>
  );
}