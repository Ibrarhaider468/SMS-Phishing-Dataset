import { motion, useReducedMotion } from "framer-motion";
import { Link2, Mail, Phone } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ApiError, predict } from "../lib/api";
import { segments } from "../lib/highlight";
import { CLASS_COLOR, CLASS_ORDER } from "../lib/labels";
import type { ExampleItem, PredictResult } from "../types";
import { Section, Skeleton } from "./Section";

const MAX = 1000;

const FLAG_META = [
  { key: "url", label: "URL", Icon: Link2 },
  { key: "email", label: "Email", Icon: Mail },
  { key: "phone", label: "Phone", Icon: Phone },
] as const;

function Highlighted({ text, result }: { text: string; result: PredictResult | null }) {
  const parts = result ? segments(text, result.explanation) : [{ kind: "text" as const, text }];
  const color = result ? CLASS_COLOR[result.label] ?? "#d6ff4a" : "#d6ff4a";

  return (
    <p className="text-[15px] leading-relaxed whitespace-pre-wrap">
      {parts.map((part, index) =>
        part.kind === "text" ? (
          <span key={index}>{part.text}</span>
        ) : (
          <span key={index} className="group relative inline">
            <mark
              tabIndex={0}
              className="rounded px-0.5 text-inherit"
              style={{ backgroundColor: `${color}55`, boxShadow: `inset 0 -2px 0 ${color}` }}
            >
              {part.text}
            </mark>
            <span
              role="tooltip"
              className="pointer-events-none absolute bottom-full left-0 z-10 mb-1 hidden rounded-md bg-stamp px-2 py-1 text-xs font-medium whitespace-nowrap text-stamp-ink group-hover:block group-focus-within:block"
            >
              {part.mark.token} · weight {part.mark.weight.toFixed(3)}
            </span>
          </span>
        ),
      )}
    </p>
  );
}

function Ring({ value, label }: { value: number; label: string }) {
  const radius = 34;
  const length = 2 * Math.PI * radius;
  const color = CLASS_COLOR[label] ?? "#d6ff4a";
  return (
    <svg viewBox="0 0 88 88" className="h-24 w-24" role="img" aria-label={`Confidence ${Math.round(value * 100)} percent`}>
      <circle cx="44" cy="44" r={radius} fill="none" stroke="var(--line)" strokeWidth="7" />
      <circle
        cx="44"
        cy="44"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={`${length * value} ${length}`}
        transform="rotate(-90 44 44)"
      />
      <text x="44" y="48" textAnchor="middle" fill="var(--text)" fontSize="14" fontFamily="Inter, sans-serif">
        {Math.round(value * 100)}%
      </text>
    </svg>
  );
}

export function Demo({
  examples,
  loadingExamples,
  apiDown,
}: {
  examples: ExampleItem[] | null;
  loadingExamples: boolean;
  apiDown: boolean;
}) {
  const reduce = useReducedMotion();
  const [text, setText] = useState("");
  const [shown, setShown] = useState("");
  const [result, setResult] = useState<PredictResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(message: string) {
    setError("");
    if (!message.trim()) {
      setError("text khali nahi ho sakta");
      setResult(null);
      return;
    }
    if (message.length > MAX) {
      setError("text 1000 characters se lamba hai");
      setResult(null);
      return;
    }
    setBusy(true);
    try {
      const next = await predict(message);
      setResult(next);
      setShown(message);
    } catch (err) {
      setResult(null);
      setError(err instanceof ApiError ? err.detail : "Predict fail ho gaya.");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void run(text);
  }

  function clear() {
    setText("");
    setShown("");
    setResult(null);
    setError("");
  }

  const over = text.length > MAX;
  const label = result?.label ?? "ham";

  return (
    <Section
      id="demo"
      index="02 — Live"
      title="Put a message on the glass."
      lede="Type, paste, or pick a test SMS the model already gets right. Highlights use the original character offsets, so the link you see is the link that was scored."
    >
      {apiDown ? (
        <p role="alert" className="mb-5 rounded-2xl border border-smish/40 bg-smish/10 px-4 py-3 text-sm">
          API down hai. Project root se `uvicorn api.main:app --reload` chalao, phir page refresh karo.
        </p>
      ) : null}
      <div className="grid min-w-0 grid-cols-1 items-start gap-8 lg:grid-cols-[380px_1fr]">
        <form onSubmit={onSubmit} className="mx-auto w-full max-w-[380px]" aria-busy={busy}>
          <div className="rounded-[2rem] border border-line bg-canvas-2 p-3 shadow-[0_24px_60px_-36px_rgba(0,0,0,0.6)]">
            <div className="overflow-hidden rounded-[1.5rem] border border-line bg-surface">
              <div className="flex items-center justify-between px-4 py-3 text-xs text-muted">
                <span>Unknown</span>
                <span>SMS</span>
              </div>
              <div className="relative min-h-36 px-4 pb-4">
                {shown && result ? (
                  <Highlighted text={shown} result={result} />
                ) : (
                  <p className="text-sm text-muted">The analyzed message lands here, with suspicious spans marked.</p>
                )}
                {busy ? <span className="scanline absolute inset-x-4 h-8" aria-hidden="true" /> : null}
              </div>
              <div className="border-t border-line p-3">
                <label htmlFor="sms" className="sr-only">
                  SMS text
                </label>
                <textarea
                  id="sms"
                  value={text}
                  maxLength={1200}
                  onChange={(event) => setText(event.target.value)}
                  placeholder="Paste an SMS…"
                  rows={4}
                  className="w-full resize-none bg-transparent text-sm leading-relaxed outline-none"
                  aria-describedby="sms-count sms-error"
                />
                <div className="mt-2 flex items-center justify-between gap-3">
                  <span id="sms-count" className={over ? "text-sm text-smish" : "text-sm text-muted"}>
                    {text.length}/{MAX}
                  </span>
                  <div className="flex gap-2">
                    <button type="button" onClick={clear} className="h-10 rounded-full border border-line px-3 text-sm">
                      Clear
                    </button>
                    <button
                      type="submit"
                      disabled={busy}
                      className="h-10 rounded-full bg-stamp px-4 text-sm font-medium text-stamp-ink disabled:opacity-60"
                    >
                      {busy ? "Reading…" : "Analyze"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {error ? (
            <p id="sms-error" role="alert" className="mt-3 text-sm text-smish">
              {error}
            </p>
          ) : (
            <p id="sms-error" className="sr-only">
              No error
            </p>
          )}
        </form>

        <div className="grid min-w-0 grid-cols-1 gap-4" aria-live="polite">
          {busy ? (
            <div className="grid gap-3">
              <Skeleton className="h-28" />
              <Skeleton className="h-24" />
            </div>
          ) : result ? (
            <>
              {result.language_warning ? (
                <p role="status" className="rounded-2xl border border-spam/50 bg-spam/15 px-4 py-3 text-sm">
                  {result.warning_text}
                </p>
              ) : null}
              <article className="rounded-3xl border border-line bg-surface p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs tracking-[0.18em] text-muted uppercase">Label</p>
                    <h3 className="mt-1 font-display text-4xl capitalize" style={{ color: CLASS_COLOR[label] }}>
                      {result.label}
                    </h3>
                    <p className="mt-1 text-sm text-muted">
                      {result.label === "ham"
                        ? "Looks like an ordinary message."
                        : result.label === "spam"
                          ? "Looks like an unsolicited offer."
                          : "Looks like a message trying to steal something."}
                    </p>
                  </div>
                  <Ring value={result.confidence} label={result.label} />
                </div>
                <ul className="mt-5 grid gap-3">
                  {CLASS_ORDER.map((name) => {
                    const score = result.probabilities[name] ?? 0;
                    return (
                      <li key={name}>
                        <div className="mb-1 flex justify-between text-sm">
                          <span className="capitalize">{name}</span>
                          <span className="text-muted">{Math.round(score * 1000) / 10}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-canvas-2">
                          <motion.div
                            className="h-full rounded-full"
                            style={{ background: CLASS_COLOR[name] }}
                            initial={reduce ? false : { width: 0 }}
                            animate={{ width: `${score * 100}%` }}
                            transition={{ duration: 0.6 }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </article>
              <div className="flex flex-wrap gap-2">
                {FLAG_META.map(({ key, label: flagLabel, Icon }) => {
                  const on = result.flags[key] === 1;
                  return (
                    <span
                      key={key}
                      className={
                        on
                          ? "inline-flex items-center gap-2 rounded-full border border-accent/50 bg-accent/15 px-3 py-1.5 text-sm"
                          : "inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm text-muted"
                      }
                    >
                      <Icon size={14} aria-hidden="true" />
                      {flagLabel} {on ? "detected" : "absent"}
                    </span>
                  );
                })}
              </div>
              {shown !== text ? <p className="text-sm text-muted">Draft changed. Analyze again to refresh the marks.</p> : null}
            </>
          ) : (
            <article className="rounded-3xl border border-dashed border-line bg-surface/60 p-6 text-muted">
              The label card, confidence ring, and three probability bars appear after Analyze.
            </article>
          )}

          <div>
            <p className="mb-2 text-sm text-muted">Quick examples from the held-out test set</p>
            {loadingExamples ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {Array.from({ length: 8 }, (_, index) => (
                  <Skeleton key={index} className="h-16" />
                ))}
              </div>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {(examples ?? []).map((example) => (
                  <li key={example.text}>
                    <button
                      type="button"
                      onClick={() => {
                        setText(example.text);
                        void run(example.text);
                      }}
                      className="h-full w-full rounded-2xl border border-line bg-surface px-3 py-2 text-left hover:border-accent"
                    >
                      <span className="mb-1 flex items-center gap-2 text-xs">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: CLASS_COLOR[example.true_label] }}
                          aria-hidden="true"
                        />
                        <span className="capitalize text-muted">True {example.true_label}</span>
                      </span>
                      <span className="line-clamp-2 text-sm">{example.text}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}
