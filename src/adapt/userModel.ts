import type {
  ContractType,
  Role,
  Situation,
  Tenure,
  UserProfile,
  WorkType,
} from "@/lib/profile";

export type AttrSource = "stated by user" | "inferred from answers" | "default";

export interface TrackedAttr<T> {
  value: T;
  source: AttrSource;
  confidence: number;
}

export interface AdaptiveUserModel {
  role: TrackedAttr<Role>;
  work_type: TrackedAttr<WorkType>;
  contract_type: TrackedAttr<ContractType>;
  tenure: TrackedAttr<Tenure>;
  situations: TrackedAttr<Situation[]>;
  language: TrackedAttr<"en" | "am">;
  detail_level: TrackedAttr<"summary" | "detailed">;
}

export function createDefaultUserModel(
  lang: "en" | "am" = "en"
): AdaptiveUserModel {
  return {
    role: { value: "worker", source: "default", confidence: 0.5 },
    work_type: { value: "regular_employee", source: "default", confidence: 0.5 },
    contract_type: { value: "indefinite", source: "default", confidence: 0.5 },
    tenure: { value: "1_to_5_years", source: "default", confidence: 0.5 },
    situations: { value: ["dismissed"], source: "default", confidence: 0.5 },
    language: { value: lang, source: "default", confidence: 1.0 },
    detail_level: { value: "summary", source: "default", confidence: 0.7 },
  };
}

export function setExplicitAttr<K extends keyof AdaptiveUserModel>(
  model: AdaptiveUserModel,
  key: K,
  value: AdaptiveUserModel[K]["value"]
): AdaptiveUserModel {
  return {
    ...model,
    [key]: {
      value,
      source: "stated by user" as AttrSource,
      confidence: 1.0,
    },
  };
}

/**
 * Inferred values NEVER override stated ones silently.
 */
export function setInferredAttr<K extends keyof AdaptiveUserModel>(
  model: AdaptiveUserModel,
  key: K,
  value: AdaptiveUserModel[K]["value"],
  confidence = 0.8
): AdaptiveUserModel {
  if (model[key].source === "stated by user") {
    return model;
  }
  return {
    ...model,
    [key]: {
      value,
      source: "inferred from answers" as AttrSource,
      confidence,
    },
  };
}

export function toUserProfile(
  model: AdaptiveUserModel,
  freeText?: string
): UserProfile {
  return {
    role: model.role.value,
    work_type: model.work_type.value,
    contract_type: model.contract_type.value,
    tenure: model.tenure.value,
    situations:
      model.situations.value.length > 0 ? model.situations.value : ["other"],
    ...(freeText?.trim() ? { free_text: freeText.trim() } : {}),
  };
}

export interface TraceExplanationItem {
  attribute: string;
  effect: string;
}

export function explainPipelineAdaptation(
  model: AdaptiveUserModel,
  trace: {
    gateResult: "applies" | "does_not_apply" | "unclear";
    chaptersDisplay?: string[];
    rulesUsedCount: number;
  }
): TraceExplanationItem[] {
  const items: TraceExplanationItem[] = [];
  items.push({
    attribute: `work_type = ${model.work_type.value} (${model.work_type.source})`,
    effect: `Applicability check returned "${trace.gateResult}".`,
  });
  if (trace.chaptersDisplay && trace.chaptersDisplay.length > 0) {
    items.push({
      attribute: `situations = ${model.situations.value.join(", ")} (${model.situations.source})`,
      effect: `Searched chapters: ${trace.chaptersDisplay.join("; ")}.`,
    });
  }
  items.push({
    attribute: `role = ${model.role.value} (${model.role.source})`,
    effect:
      model.role.value === "worker"
        ? `Framed answer around worker rights and matched ${trace.rulesUsedCount} rule(s).`
        : `Framed answer around employer obligations and matched ${trace.rulesUsedCount} rule(s).`,
  });
  items.push({
    attribute: `language = ${model.language.value} (${model.language.source})`,
    effect:
      model.language.value === "am"
        ? "Displayed Amharic interface and translated answer prose while keeping law text in English."
        : "Displayed English interface and answer.",
  });
  return items;
}

export function hasActiveProfile(model: AdaptiveUserModel): boolean {
  return (
    model.role.source !== "default" ||
    model.work_type.source !== "default" ||
    model.contract_type.source !== "default" ||
    model.tenure.source !== "default" ||
    model.situations.source !== "default"
  );
}

export function formatProfileSummary(model: AdaptiveUserModel): string {
  const roleLabel = model.role.value === "employer" ? "Employer" : "Worker";
  const workLabel = model.work_type.value.replace(/_/g, " ");
  const sits = model.situations.value
    .map((s) => s.replace(/_/g, " "))
    .join(", ");
  return `${roleLabel} · ${workLabel}${sits ? ` · ${sits}` : ""}`;
}
