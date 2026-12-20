import { useEffect, useState } from "react";
import { About } from "./components/About";
import { Demo } from "./components/Demo";
import { Hero } from "./components/Hero";
import { Insights } from "./components/Insights";
import { Limits } from "./components/Limits";
import { Method } from "./components/Method";
import { Nav } from "./components/Nav";
import { Performance } from "./components/Performance";
import { getExamples, getHealth, getMetrics, getTopFeatures } from "./lib/api";
import type { ExampleItem, Health, MetricsFile, TopFeatures } from "./types";

export default function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [metrics, setMetrics] = useState<MetricsFile | null>(null);
  const [features, setFeatures] = useState<TopFeatures | null>(null);
  const [examples, setExamples] = useState<ExampleItem[] | null>(null);
  const [apiDown, setApiDown] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    Promise.all([getHealth(), getMetrics(), getTopFeatures(), getExamples()])
      .then(([nextHealth, nextMetrics, nextFeatures, nextExamples]) => {
        if (!live) return;
        setHealth(nextHealth);
        setMetrics(nextMetrics);
        setFeatures(nextFeatures);
        setExamples(nextExamples.examples);
      })
      .catch(() => {
        if (live) setApiDown(true);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, []);

  return (
    <>
      <a
        href="#demo"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-stamp focus:px-4 focus:py-2 focus:text-stamp-ink"
      >
        Skip to demo
      </a>
      <Nav />
      <main>
        <Hero health={health} apiDown={apiDown} />
        <Demo examples={examples} loadingExamples={loading} apiDown={apiDown} />
        <Performance metrics={metrics} loading={loading} />
        <Insights features={features} loading={loading} />
        <Method />
        <Limits />
        <About />
      </main>
    </>
  );
}
