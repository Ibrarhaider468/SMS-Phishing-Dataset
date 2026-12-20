import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useTone } from "../hooks/useTone";
import { CLASS_COLOR } from "../lib/labels";
import type { TopFeatures } from "../types";
import { Section, Skeleton } from "./Section";

const COUNTS = [
  { label: "ham", count: 4834 },
  { label: "smishing", count: 629 },
  { label: "spam", count: 489 },
];

const LENGTHS = [
  { label: "ham", median: 53, mean: 70.7, max: 910 },
  { label: "spam", median: 143, mean: 133.9, max: 379 },
  { label: "smishing", median: 146, mean: 139.6, max: 383 },
];

export function Insights({ features, loading }: { features: TopFeatures | null; loading: boolean }) {
  const tone = useTone();
  const total = COUNTS.reduce((sum, item) => sum + item.count, 0);

  return (
    <Section
      id="dataset"
      index="04 — Corpus"
      title="Ham fills the room."
      lede="Clean set, after duplicate removal: 4,834 ham, 629 smishing, 489 spam. The model has far more ordinary texts than traps, which is why macro F1 matters more than accuracy."
    >
      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[280px_1fr]">
        <article className="rounded-3xl border border-line bg-surface p-4">
          <h3 className="px-2 font-display text-2xl">Class mix</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={COUNTS} dataKey="count" nameKey="label" innerRadius={58} outerRadius={84} paddingAngle={3} stroke="none">
                  {COUNTS.map((item) => (
                    <Cell key={item.label} fill={CLASS_COLOR[item.label]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: tone.surface, border: `1px solid ${tone.line}`, borderRadius: 12, color: tone.ink }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="grid gap-1 px-2 text-sm">
            {COUNTS.map((item) => (
              <li key={item.label} className="flex justify-between capitalize">
                <span>{item.label}</span>
                <span className="text-muted">
                  {item.count.toLocaleString()} · {Math.round((item.count / total) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </article>

        <div className="grid min-w-0 grid-cols-1 gap-4">
          <article className="rounded-3xl border border-line bg-surface p-5">
            <h3 className="font-display text-2xl">Words the linear model leans on</h3>
            <p className="mt-1 text-sm text-muted">Top word features from the demo model. Char fragments are left out.</p>
            {loading || !features ? (
              <Skeleton className="mt-4 h-40" />
            ) : (
              <div className="mt-4 grid gap-5 md:grid-cols-3">
                {["ham", "spam", "smishing"].map((label) => {
                  const words = (features[label] ?? [])
                    .filter((item) => item.feature.startsWith("word:"))
                    .slice(0, 6);
                  const max = Math.max(...words.map((item) => item.coefficient), 0.01);
                  return (
                    <div key={label}>
                      <p className="mb-2 text-sm font-medium capitalize" style={{ color: CLASS_COLOR[label] }}>
                        {label}
                      </p>
                      <ul className="grid gap-2">
                        {words.map((item) => (
                          <li key={item.feature}>
                            <div className="mb-1 flex justify-between text-xs">
                              <span>{item.feature.slice(5)}</span>
                              <span className="text-muted">{item.coefficient.toFixed(2)}</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-canvas-2">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${(item.coefficient / max) * 100}%`, background: CLASS_COLOR[label] }}
                              />
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </article>
          <article className="rounded-3xl border border-line bg-surface p-5">
            <h3 className="font-display text-2xl">Message length</h3>
            <p className="mt-1 text-sm text-muted">Characters on the clean set. Spam and smishing run longer than ham.</p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-3">
              {LENGTHS.map((item) => (
                <li key={item.label} className="rounded-2xl border border-line px-3 py-3">
                  <p className="text-sm capitalize" style={{ color: CLASS_COLOR[item.label] }}>
                    {item.label}
                  </p>
                  <p className="mt-1 font-display text-3xl">{item.median}</p>
                  <p className="text-xs text-muted">median · mean {item.mean} · max {item.max}</p>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </Section>
  );
}
