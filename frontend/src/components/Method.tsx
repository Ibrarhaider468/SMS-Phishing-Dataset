import { motion, useReducedMotion } from "framer-motion";
import { Section } from "./Section";

const STEPS = [
  ["Clean", "Lowercase the SMS. Links, emails, phones, and leftover digits become url, email, phone, and num."],
  ["TF-IDF", "Word n-grams (1–2) plus character n-grams (2–5). No stopword list, no stemming."],
  ["Model", "Logistic Regression, class_weight balanced, tuned on train only. The demo model is this pipeline."],
  ["Explain", "Each token’s share is coefficient times TF-IDF. We map url and phone back onto the original characters."],
];

export function Method() {
  const reduce = useReducedMotion();

  return (
    <Section
      id="method"
      index="05 — Method"
      title="Four steps, no mystery box."
      lede="The same cleaner from training runs at request time. Nothing is fit on the message you paste."
    >
      <ol className="grid gap-3 md:grid-cols-4">
        {STEPS.map(([title, copy], index) => (
          <motion.li
            key={title}
            className="rounded-3xl border border-line bg-surface p-4"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ delay: reduce ? 0 : index * 0.08 }}
          >
            <span className="font-display text-3xl text-accent">0{index + 1}</span>
            <h3 className="mt-3 font-display text-2xl">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{copy}</p>
          </motion.li>
        ))}
      </ol>
    </Section>
  );
}
