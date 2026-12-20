import type { TokenHit } from "../types";

export interface MarkInfo {
  token: string;
  weight: number;
}

export type Segment =
  | { kind: "text"; text: string }
  | { kind: "mark"; text: string; mark: MarkInfo };

// Zyada weight wala span rehta hai jab do highlights overlap karein.
export function segments(text: string, items: TokenHit[]): Segment[] {
  const ranked = items
    .filter((item) => item.start !== null && item.end !== null && item.end > item.start)
    .map((item) => ({
      start: item.start as number,
      end: item.end as number,
      token: item.token,
      weight: item.weight,
    }))
    .sort((a, b) => b.weight - a.weight);

  const kept: typeof ranked = [];
  for (const span of ranked) {
    const overlaps = kept.some((other) => !(span.end <= other.start || span.start >= other.end));
    if (!overlaps) kept.push(span);
  }
  kept.sort((a, b) => a.start - b.start);

  const parts: Segment[] = [];
  let cursor = 0;
  for (const span of kept) {
    const start = Math.max(0, Math.min(span.start, text.length));
    const end = Math.max(start, Math.min(span.end, text.length));
    if (start > cursor) parts.push({ kind: "text", text: text.slice(cursor, start) });
    if (end > start) {
      parts.push({
        kind: "mark",
        text: text.slice(start, end),
        mark: { token: span.token, weight: span.weight },
      });
    }
    cursor = Math.max(cursor, end);
  }
  if (cursor < text.length) parts.push({ kind: "text", text: text.slice(cursor) });
  return parts;
}
