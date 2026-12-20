import { Section } from "./Section";

export function About() {
  return (
    <Section
      id="about"
      index="07 — Desk"
      title="About, team, sources."
      lede="Names and the paper citation are placeholders until the write-up is fixed."
    >
      <div className="grid gap-4 md:grid-cols-3">
        <article className="rounded-3xl border border-line bg-surface p-5">
          <h3 className="font-display text-2xl">Team</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li>[team member placeholder]</li>
            <li>[team member placeholder]</li>
            <li>[team member placeholder]</li>
          </ul>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <h3 className="font-display text-2xl">Dataset</h3>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            SMS Phishing Dataset for Machine Learning and Pattern Recognition. Sandhya Mishra and Devpriya Soni.
            Mendeley Data. [dataset link placeholder]
          </p>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-5">
          <h3 className="font-display text-2xl">Paper</h3>
          <p className="mt-3 text-sm leading-relaxed text-muted">[original paper citation placeholder]</p>
        </article>
      </div>
      <p className="mt-8 text-sm text-muted">Wiremark · student exhibition · no messages leave this browser except the one you send to the local API.</p>
    </Section>
  );
}
