import followupRules from "../../data/adapt/followup_rules.json";
import screeningRules from "../../data/adapt/screening_rules.json";
import type { ContractType, WorkType } from "@/lib/profile";
import {
  setInferredAttr,
  type AdaptiveUserModel,
} from "./userModel";

export interface AdaptiveQuestion {
  id: string;
  kind: "screening" | "followup";
  question_en: string;
  why_en: string;
  article_refs: string[];
  type: "yes_no" | "choice";
  options?: { value: string; label_en: string }[];
}

export function getAdaptiveQuestions(
  model: AdaptiveUserModel,
  maxQuestions = 3
): AdaptiveQuestion[] {
  const out: AdaptiveQuestion[] = [];

  if (model.work_type.value === "other_unsure") {
    for (const r of screeningRules) {
      if (out.length >= maxQuestions) break;
      out.push({
        id: r.id,
        kind: "screening",
        question_en: r.question_en,
        why_en: r.why_en,
        article_refs: r.article_refs,
        type: "yes_no",
      });
    }
    return out;
  }

  for (const r of followupRules) {
    if (out.length >= maxQuestions) break;
    if (model.situations.value.includes(r.situation as never)) {
      if (
        r.id === "fu_dismissed_probation" &&
        model.contract_type.source === "stated by user" &&
        model.contract_type.value === "probation"
      ) {
        continue;
      }
      out.push({
        id: r.id,
        kind: "followup",
        question_en: r.question_en,
        why_en: r.why_en,
        article_refs: r.article_refs,
        type: r.type as "yes_no" | "choice",
        options: "options" in r ? r.options : undefined,
      });
    }
  }

  return out;
}

export function applyAdaptiveAnswers(
  model: AdaptiveUserModel,
  answers: Record<string, string>
): { model: AdaptiveUserModel; factsLine: string } {
  let nextModel = model;
  const facts: string[] = [];

  // Screening rules (if work_type is other_unsure)
  if (nextModel.work_type.value === "other_unsure") {
    let matchedWorkType: WorkType | null = null;
    for (const r of screeningRules) {
      if (answers[r.id] === "yes") {
        matchedWorkType = r.yes_work_type as WorkType;
        break;
      }
    }
    if (matchedWorkType) {
      // Explicit screening answers override default/other_unsure safely
      nextModel = {
        ...nextModel,
        work_type: {
          value: matchedWorkType,
          source: "inferred from answers",
          confidence: 0.9,
        },
      };
    } else {
      nextModel = setInferredAttr(nextModel, "work_type", "other_unsure", 0.7);
    }
  }

  // Situation follow-ups
  for (const r of followupRules) {
    const ans = answers[r.id];
    if (!ans || ans === "skip") continue;

    if (
      r.id === "fu_dismissed_probation" &&
      ans === "yes" &&
      "yes_updates" in r &&
      r.yes_updates?.contract_type
    ) {
      nextModel = setInferredAttr(
        nextModel,
        "contract_type",
        r.yes_updates.contract_type as ContractType,
        0.9
      );
    }
    facts.push(r.fact_template.replace("{answer}", ans));
  }

  return {
    model: nextModel,
    factsLine: facts.length > 0 ? `Facts: ${facts.join("; ")}.` : "",
  };
}
