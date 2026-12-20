import type { ExampleItem, Health, MetricsFile, PredictResult, TopFeatures } from "../types";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new ApiError(0, "API band hai. Pehle server chalao: uvicorn api.main:app --reload");
  }
  if (!response.ok) {
    let detail = "Request fail ho gayi.";
    try {
      const body = (await response.json()) as { detail?: unknown };
      if (typeof body.detail === "string") detail = body.detail;
    } catch {
      detail = response.statusText || detail;
    }
    throw new ApiError(response.status, detail);
  }
  return (await response.json()) as T;
}

export function getHealth() {
  return request<Health>("/health");
}

export function getMetrics() {
  return request<MetricsFile>("/metrics");
}

export function getTopFeatures() {
  return request<TopFeatures>("/top-features");
}

export function getExamples() {
  return request<{ examples: ExampleItem[] }>("/examples");
}

export function predict(text: string) {
  return request<PredictResult>("/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
}
