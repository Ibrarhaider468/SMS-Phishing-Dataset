import { useState, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useTone } from "../hooks/useTone";
import { CLASS_COLOR, CLASS_ORDER, formatScore, prettyModel } from "../lib/labels";
import type { MetricsFile } from "../types";
import { Section, Skeleton } from "./Section";

export function Performance({ metrics, loading }: { metrics: MetricsFile | null; loading: boolean }) {
  const tone = useTone();
  const names = metrics ? Object.keys(metrics.models) : [];
  const [modelName, setModelName] = useState("LogisticRegression");
  const [cell, setCell] = useState<string | null>(null);
  const activeName = metrics && metrics.models[modelName] ? modelName : names[0];
  const active = activeName && metrics ? metrics.models[activeName] : null;
  const labels = metrics?.class_names ?? [...CLASS_ORDER];

  const rows =
    metrics === null
      ? []
      : names.map((name) => ({
          name: prettyModel(name),
          macro: metrics.models[name].macro_f1,
          ham: metrics.models[name].f1_ham,
          spam: metrics.models[name].f1_spam,
          smishing: metrics.models[name].f1_smishing,
        }));

  return (
    <Section
      id="performance"
      index="03 — Scores"
      title="Four models, one small test."
      lede="Held-out test metrics. The live demo uses Logistic Regression because it has probabilities and coefficients. Multinomial NB scored higher, and the test set is only 1,191 messages."
    >
      {loading || !metrics || !active || !activeName ? (
        <div className="grid gap-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-64" />
        </div>
      ) : (
        <div className="grid min-w-0 grid-cols-1 gap-6">
          <div className="max-w-full min-w-0 overflow-x-auto rounded-3xl border border-line">
            <table className="w-full min-w-[680px] text-left text-sm">
              <caption className="sr-only">Test metrics for four classifiers</caption>
              <thead className="bg-canvas-2 text-muted">
                <tr>
                  {["Model", "Accuracy", "Macro F1", "Ham F1", "Spam F1", "Smishing F1"].map((heading) => (
                    <th key={heading} className="px-4 py-3 font-medium">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {names.map((name) => {
                  const row = metrics.models[name];
                  const demo = name === "LogisticRegression";
                  return (
                    <tr key={name} className={demo ? "bg-accent/10" : "border-t border-line"}>
                      <th className="px-4 py-3 font-medium">
                        {prettyModel(name)}
                        {demo ? <span className="ml-2 text-xs text-muted">demo</span> : null}
                      </th>
                      <td className="px-4 py-3">{formatScore(row.accuracy)}</td>
                      <td className="px-4 py-3">{formatScore(row.macro_f1)}</td>
                      <td className="px-4 py-3">{formatScore(row.f1_ham)}</td>
                      <td className="px-4 py-3">{formatScore(row.f1_spam)}</td>
                      <td className="px-4 py-3">{formatScore(row.f1_smishing)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
            <ChartCard title="Macro F1">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={rows} margin={{ left: 0, right: 8, top: 8 }}>
                  <CartesianGrid stroke={tone.line} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: tone.muted, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0.8, 1]} tick={{ fill: tone.muted, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: tone.line, opacity: 0.35 }}
                    contentStyle={{ background: tone.surface, border: `1px solid ${tone.line}`, borderRadius: 12, color: tone.ink }}
                  />
                  <Bar dataKey="macro" fill="#d6ff4a" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
            <ChartCard title="Per-class F1">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={rows} margin={{ left: 0, right: 8, top: 8 }}>
                  <CartesianGrid stroke={tone.line} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: tone.muted, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0.7, 1]} tick={{ fill: tone.muted, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: tone.line, opacity: 0.35 }}
                    contentStyle={{ background: tone.surface, border: `1px solid ${tone.line}`, borderRadius: 12, color: tone.ink }}
                  />
                  <Bar dataKey="ham" fill={CLASS_COLOR.ham} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="spam" fill={CLASS_COLOR.spam} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="smishing" fill={CLASS_COLOR.smishing} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <div className="rounded-3xl border border-line bg-surface p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="font-display text-2xl">Confusion matrix</h3>
                <p className="text-sm text-muted">Rows are the true class. Columns are the prediction.</p>
              </div>
              <div role="radiogroup" aria-label="Model" className="flex flex-wrap gap-2">
                {names.map((name) => (
                  <button
                    key={name}
                    type="button"
                    role="radio"
                    aria-checked={name === activeName}
                    onClick={() => {
                      setModelName(name);
                      setCell(null);
                    }}
                    className={
                      name === activeName
                        ? "rounded-full bg-stamp px-3 py-1.5 text-sm text-stamp-ink"
                        : "rounded-full border border-line px-3 py-1.5 text-sm"
                    }
                  >
                    {prettyModel(name)}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-5 max-w-full min-w-0 overflow-x-auto">
              <table className="border-separate border-spacing-2">
                <caption className="sr-only">{prettyModel(activeName)} confusion matrix</caption>
                <thead>
                  <tr>
                    <th />
                    {labels.map((label) => (
                      <th key={label} className="px-2 text-xs font-medium capitalize text-muted">
                        pred {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {labels.map((trueLabel, row) => (
                    <tr key={trueLabel}>
                      <th className="pr-2 text-left text-xs font-medium capitalize text-muted">true {trueLabel}</th>
                      {labels.map((predLabel, column) => {
                        const count = active.confusion_matrix[row]?.[column] ?? 0;
                        const share = active.confusion_matrix_normalized[row]?.[column] ?? 0;
                        const key = `${row}-${column}`;
                        return (
                          <td key={predLabel}>
                            <button
                              type="button"
                              aria-pressed={cell === key}
                              onClick={() => setCell(key)}
                              className="flex h-16 w-20 flex-col items-center justify-center rounded-xl text-sm"
                              style={{
                                background: `color-mix(in srgb, ${CLASS_COLOR[trueLabel]} ${Math.round(share * 100)}%, var(--surface))`,
                              }}
                            >
                              <span className="font-medium">{count}</span>
                              <span className="text-xs text-muted">{Math.round(share * 100)}%</span>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-sm text-muted" aria-live="polite">
              {cell && active
                ? describeCell(cell, labels, active.confusion_matrix, active.confusion_matrix_normalized)
                : "Ek cell chuno to count aur share yahan aaye."}
            </p>
          </div>
        </div>
      )}
    </Section>
  );
}

function ChartCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="min-w-0 overflow-hidden rounded-3xl border border-line bg-surface p-4">
      <h3 className="mb-2 px-2 font-display text-2xl">{title}</h3>
      {children}
    </article>
  );
}

function describeCell(key: string, labels: string[], counts: number[][], shares: number[][]) {
  const [rowText, columnText] = key.split("-");
  const row = Number(rowText);
  const column = Number(columnText);
  const count = counts[row]?.[column] ?? 0;
  const share = shares[row]?.[column] ?? 0;
  return `True ${labels[row]}, predicted ${labels[column]}: ${count} (${Math.round(share * 1000) / 10}%).`;
}
