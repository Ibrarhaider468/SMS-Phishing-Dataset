import { useEffect, useState } from "react";

export interface Tone {
  ink: string;
  muted: string;
  line: string;
  surface: string;
}

const FALLBACK: Tone = {
  ink: "#f4f1e8",
  muted: "#b7bbaf",
  line: "#31362c",
  surface: "#1b1e17",
};

export function useTone(): Tone {
  const [tone, setTone] = useState<Tone>(FALLBACK);

  useEffect(() => {
    const read = () => {
      const style = getComputedStyle(document.documentElement);
      setTone({
        ink: style.getPropertyValue("--text").trim() || FALLBACK.ink,
        muted: style.getPropertyValue("--muted").trim() || FALLBACK.muted,
        line: style.getPropertyValue("--line").trim() || FALLBACK.line,
        surface: style.getPropertyValue("--surface").trim() || FALLBACK.surface,
      });
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return tone;
}
