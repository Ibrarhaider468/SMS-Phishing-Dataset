import { Section } from "./Section";

const NOTES = [
  ["Spam and smishing trade places", "Offers and threats share words like claim, prize, and call. That pair is the main confusion."],
  [
    "English SMS only",
    "A banner appears when more than 30% of the characters are non-ASCII letters, such as Urdu, Arabic, or Hindi script. Roman Urdu is written with Latin letters, so this check does not catch it.",
  ],
  ["A small set", "Under six thousand messages after cleaning. High ham F1 does not mean the model has seen every scam."],
  ["Two labels disagree", "The same text appears once as spam and once as smishing. That is a data error, not a model win."],
  ["A student desk", "Built for a viva and an exhibition. It is not a phone filter and it does not send messages anywhere."],
];

export function Limits() {
  return (
    <Section
      id="limits"
      index="06 — Limits"
      title="What this desk will not claim."
      lede="The scores are real on this test split. They are not a promise about tomorrow’s SMS."
    >
      <ul className="grid gap-3 md:grid-cols-2">
        {NOTES.map(([title, copy]) => (
          <li key={title} className="rounded-3xl border border-line bg-surface p-5">
            <h3 className="font-display text-2xl">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{copy}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
