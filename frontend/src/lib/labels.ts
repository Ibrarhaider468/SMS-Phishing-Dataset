export const CLASS_ORDER = ["ham", "spam", "smishing"] as const;

export const CLASS_COLOR: Record<string, string> = {
  ham: "#1f9d6a",
  spam: "#c4841d",
  smishing: "#d24b4b",
};

const MODEL_NAMES: Record<string, string> = {
  LogisticRegression: "Logistic Regression",
  LinearSVC: "Linear SVC",
  MultinomialNB: "Multinomial NB",
  RandomForest: "Random Forest",
};

export function prettyModel(name: string) {
  return MODEL_NAMES[name] ?? name;
}

export function formatScore(value: number) {
  return value.toFixed(3);
}
