import { Menu, Moon, Sun, X } from "lucide-react";
import { useState } from "react";
import { useTheme } from "../hooks/useTheme";
import { Mark } from "./Mark";

const LINKS = [
  ["demo", "Demo"],
  ["performance", "Performance"],
  ["dataset", "Dataset"],
  ["method", "Method"],
  ["limits", "Limits"],
  ["about", "About"],
] as const;

export function Nav() {
  const { dark, toggle } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <a href="#top" className="flex items-center gap-2.5 rounded-md">
          <Mark />
          <span className="font-display text-xl tracking-tight">Wiremark</span>
        </a>
        <nav className="hidden items-center gap-5 lg:flex" aria-label="Page">
          {LINKS.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="text-sm text-muted hover:text-ink">
              {label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggle}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm"
            aria-pressed={dark}
          >
            {dark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
            <span>{dark ? "Light" : "Dark"}</span>
          </button>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          </button>
        </div>
      </div>
      {open ? (
        <nav id="mobile-nav" className="border-t border-line px-5 py-3 lg:hidden" aria-label="Page">
          <ul className="grid gap-1">
            {LINKS.map(([id, label]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="block rounded-lg px-2 py-2 text-base hover:bg-canvas-2"
                  onClick={() => setOpen(false)}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
