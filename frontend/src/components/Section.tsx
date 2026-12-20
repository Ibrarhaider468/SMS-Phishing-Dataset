import type { ReactNode } from "react";

export function Section({
  id,
  index,
  title,
  lede,
  children,
}: {
  id: string;
  index: string;
  title: string;
  lede: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-line px-5 py-16 sm:px-8">
      <div className="mx-auto min-w-0 max-w-6xl">
        <p className="text-xs font-medium tracking-[0.22em] text-muted uppercase">{index}</p>
        <h2 className="mt-2 font-display text-4xl tracking-tight text-ink sm:text-5xl">{title}</h2>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">{lede}</p>
        <div className="mt-8 min-w-0">{children}</div>
      </div>
    </section>
  );
}

export function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-xl bg-line/80 ${className}`} />;
}
