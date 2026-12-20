export interface TokenHit {
  token: string;
  weight: number;
  matched_text: string;
  start: number | null;
  end: number | null;
}

export interface PredictResult {
  label: string;
  confidence: number;
  probabilities: Record<string, number>;
  flags: { url: number; email: number; phone: number };
  explanation: TokenHit[];
  language_warning: boolean;
  warning_text: string;
}

export interface ExampleItem {
  text: string;
  true_label: string;
}

export interface Health {
  status: string;
  model: { name: string; version_note: string };
}

export interface ClassScores {
  precision: number;
  recall: number;
  f1: number;
  support: number;
}

export interface ModelMetrics {
  accuracy: number;
  macro_f1: number;
  weighted_f1: number;
  cv_macro_f1: number;
  f1_ham: number;
  f1_spam: number;
  f1_smishing: number;
  per_class: Record<string, ClassScores>;
  confusion_matrix: number[][];
  confusion_matrix_normalized: number[][];
}

export interface MetricsFile {
  class_names: string[];
  models: Record<string, ModelMetrics>;
}

export interface FeatureCoef {
  feature: string;
  coefficient: number;
}

export type TopFeatures = Record<string, FeatureCoef[]>;
