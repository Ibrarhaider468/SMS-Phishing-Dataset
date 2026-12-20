import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import type { Health } from "../types";

export function Hero({ health, apiDown }: { health: Health | null; apiDown: boolean }) {
  const reduce = useReducedMotion();

  return (
    <section id="top" className="relative overflow-hidden px-5 pt-16 pb-20 sm:px-8 sm:pt-24">
      <div className="mesh pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-end gap-12 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p className="text-xs font-medium tracking-[0.22em] text-muted uppercase">Exhibition desk · SMS forensics</p>
          <motion.h1
            className="mt-4 max-w-3xl font-display text-5xl leading-[0.95] tracking-tight text-ink sm:text-7xl"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            Read the wire <span className="italic text-accent">before</span> you tap.
          </motion.h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            One message. Three classes — ham, spam, smishing. Logistic Regression marks the tokens, then we paint them
            back onto the original SMS.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href="#demo"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-stamp px-5 text-sm font-medium text-stamp-ink"
            >
              Try it live
              <ArrowDown size={16} aria-hidden="true" />
            </a>
            <p className="text-sm text-muted" role="status">
              {apiDown
                ? "API offline"
                : health
                  ? `${health.model.name} · ready`
                  : "Checking the model…"}
            </p>
          </div>
        </div>
        <aside className="rounded-3xl border border-line bg-surface/80 p-5 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.45)] backdrop-blur">
          <p className="text-xs tracking-[0.18em] text-muted uppercase">On the bench</p>
          <ul className="mt-4 grid gap-3">
            {[
              ["Ham", "A normal text. Green, and usually quiet.", "bg-ham"],
              ["Spam", "A sales pitch. Amber. Often a short code.", "bg-spam"],
              ["Smishing", "A trap. Red. A link, a number, a threat.", "bg-smish"],
            ].map(([name, copy, dot]) => (
              <li key={name} className="flex gap-3 rounded-2xl border border-line px-3 py-3">
                <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
                <span>
                  <span className="block font-medium">{name}</span>
                  <span className="block text-sm text-muted">{copy}</span>
                </span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </section>
  );
}
