"use client";

import { useRef, useState } from "react";
import { useAdaptive } from "@/adapt/AdaptiveContext";
import {
  applyAdaptiveAnswers,
  getAdaptiveQuestions,
  type AdaptiveQuestion,
} from "@/adapt/followups";
import { toUserProfile, type AdaptiveUserModel } from "@/adapt/userModel";
import { EvidenceDrawer } from "@/components/EvidenceDrawer";
import { ResultView } from "@/components/ResultView";
import { useT } from "@/i18n/context";
import type { TranslationKey } from "@/i18n/en";
import type { PipelineResult } from "@/lib/generate";
import type {
  ContractType,
  Role,
  Situation,
  Tenure,
  WorkType,
} from "@/lib/profile";
import type {
  TranslatableAnswerPayload,
  TranslationGuardStats,
} from "@/lib/translationGuard";

const WORK_TYPE_OPTIONS: {
  value: WorkType;
  labelKey: TranslationKey;
  hintKey: TranslationKey;
}[] = [
  {
    value: "regular_employee",
    labelKey: "wt_regular_employee",
    hintKey: "wt_regular_employee_hint",
  },
  {
    value: "household_or_private_service",
    labelKey: "wt_household_or_private_service",
    hintKey: "wt_household_or_private_service_hint",
  },
  {
    value: "managerial_employee",
    labelKey: "wt_managerial_employee",
    hintKey: "wt_managerial_employee_hint",
  },
  {
    value: "public_or_security_service_or_judge",
    labelKey: "wt_public_or_security_service_or_judge",
    hintKey: "wt_public_or_security_service_or_judge_hint",
  },
  {
    value: "independent_contractor",
    labelKey: "wt_independent_contractor",
    hintKey: "wt_independent_contractor_hint",
  },
  {
    value: "trainee_or_education_contract",
    labelKey: "wt_trainee_or_education_contract",
    hintKey: "wt_trainee_or_education_contract_hint",
  },
  {
    value: "religious_or_charitable_org",
    labelKey: "wt_religious_or_charitable_org",
    hintKey: "wt_religious_or_charitable_org_hint",
  },
  {
    value: "diplomatic_or_international_org",
    labelKey: "wt_diplomatic_or_international_org",
    hintKey: "wt_diplomatic_or_international_org_hint",
  },
  {
    value: "other_unsure",
    labelKey: "wt_other_unsure",
    hintKey: "wt_other_unsure_hint",
  },
];

const CONTRACT_OPTIONS: { value: ContractType; labelKey: TranslationKey }[] = [
  { value: "indefinite", labelKey: "ct_indefinite" },
  { value: "fixed_term", labelKey: "ct_fixed_term" },
  { value: "task_based", labelKey: "ct_task_based" },
  { value: "probation", labelKey: "ct_probation" },
  { value: "unsure", labelKey: "ct_unsure" },
];

const TENURE_OPTIONS: { value: Tenure; labelKey: TranslationKey }[] = [
  { value: "under_3_months", labelKey: "ten_under_3_months" },
  { value: "3_to_12_months", labelKey: "ten_3_to_12_months" },
  { value: "1_to_5_years", labelKey: "ten_1_to_5_years" },
  { value: "over_5_years", labelKey: "ten_over_5_years" },
];

const SITUATION_OPTIONS: { value: Situation; labelKey: TranslationKey }[] = [
  { value: "dismissed", labelKey: "sit_dismissed" },
  { value: "unpaid_wages", labelKey: "sit_unpaid_wages" },
  { value: "overtime", labelKey: "sit_overtime" },
  { value: "leave", labelKey: "sit_leave" },
  { value: "resigning", labelKey: "sit_resigning" },
  { value: "pregnancy_maternity", labelKey: "sit_pregnancy_maternity" },
  { value: "injury", labelKey: "sit_injury" },
  { value: "other", labelKey: "sit_other" },
];

export default function GuidePage() {
  const { lang, t } = useT();
  const {
    userModel,
    setUserModel,
    updateExplicit,
    trackArticle,
    trackEvent,
    clearAllSession,
  } = useAdaptive();
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<Role>("worker");
  const [workType, setWorkType] = useState<WorkType>("regular_employee");
  const [contractType, setContractType] = useState<ContractType>("indefinite");
  const [tenure, setTenure] = useState<Tenure>("1_to_5_years");
  const [situations, setSituations] = useState<Situation[]>(["dismissed"]);
  const [freeText, setFreeText] = useState("");
  const [question, setQuestion] = useState("");

  const [showFollowups, setShowFollowups] = useState(false);
  const [followupQuestions, setFollowupQuestions] = useState<
    AdaptiveQuestion[]
  >([]);
  const [followupAnswers, setFollowupAnswers] = useState<
    Record<string, string>
  >({});

  const [showWorkHints, setShowWorkHints] = useState(false);
  const [showPrivacyDetails, setShowPrivacyDetails] = useState(false);

  const [translatingQ, setTranslatingQ] = useState(false);
  const [awaitingConfirm, setAwaitingConfirm] = useState(false);
  const [translatedQuestion, setTranslatedQuestion] = useState("");
  const [translatedFreeText, setTranslatedFreeText] = useState("");

  const [loading, setLoading] = useState(false);
  const [translatingAnswer, setTranslatingAnswer] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PipelineResult | null>(null);
  const [amTranslation, setAmTranslation] = useState<{
    translated: TranslatableAnswerPayload;
    stats: TranslationGuardStats;
  } | null>(null);
  const [evidenceTarget, setEvidenceTarget] = useState<{
    article: number;
    sub?: string;
    tab?: "text" | "official";
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const toggleSituation = (s: Situation) => {
    setSituations((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  };

  const translateQuestionForConfirm = async () => {
    const q = question.trim() || freeText.trim();
    if (!q) {
      setError(t("guide_err_empty_question"));
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setTranslatingQ(true);
    setError(null);
    try {
      const res = await fetch("/api/translate-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          text: q,
          ...(freeText.trim() ? { free_text: freeText.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429) throw new Error(t("guide_err_rate_limit"));
        throw new Error(data.error || t("guide_err_generic"));
      }
      setTranslatedQuestion(data.english || q);
      setTranslatedFreeText(data.free_text_english || "");
      setAwaitingConfirm(true);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        setError(t("guide_err_cancelled"));
      } else {
        setError(err instanceof Error ? err.message : t("guide_err_generic"));
      }
    } finally {
      setTranslatingQ(false);
    }
  };

  const translateAnswerToAm = async (
    pipelineRes: PipelineResult,
    signal: AbortSignal
  ) => {
    setTranslatingAnswer(true);
    try {
      const payload: TranslatableAnswerPayload = {
        summary: pipelineRes.answer.summary,
        key_points_claims: pipelineRes.answer.key_points.map((k) => k.claim),
        checklist_items: pipelineRes.answer.checklist.map((c) => c.item),
        deadlines_texts: pipelineRes.answer.deadlines.map((d) => d.text),
        who_to_approach: pipelineRes.answer.who_to_approach,
      };
      const res = await fetch("/api/translate-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal,
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          translated: TranslatableAnswerPayload;
          stats: TranslationGuardStats;
        };
        setAmTranslation(data);
      }
    } catch {
      // Fall back to English if translation fails
    } finally {
      setTranslatingAnswer(false);
    }
  };

  const submitQuery = async (
    targetRole: Role,
    isSwitch = false,
    overrideQuestion?: string,
    overrideFreeText?: string,
    overrideModel?: AdaptiveUserModel
  ) => {
    const activeModel = overrideModel ?? userModel;
    const activeSituations: Situation[] =
      situations.length > 0 ? situations : ["other"];
    const q = (
      overrideQuestion ??
      (lang === "am" && translatedQuestion.trim()
        ? translatedQuestion
        : question)
    ).trim();
    const ft = (
      overrideFreeText ??
      (lang === "am" && translatedFreeText.trim()
        ? translatedFreeText
        : freeText)
    ).trim();

    if (!q && !ft) {
      setError(t("guide_err_empty_question"));
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (isSwitch) setSwitchingRole(true);
    else setLoading(true);
    setError(null);
    setAmTranslation(null);

    try {
      const profilePayload = overrideModel
        ? toUserProfile(activeModel, ft)
        : {
            role: targetRole,
            work_type: workType,
            contract_type: contractType,
            tenure,
            situations: activeSituations,
            ...(ft ? { free_text: ft } : {}),
          };

      const res = await fetch("/api/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          profile: profilePayload,
          question: q || ft,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429) {
          throw new Error(t("guide_err_rate_limit"));
        }
        throw new Error(data.error || t("guide_err_generic"));
      }
      const pipelineRes = data as PipelineResult;
      setRole(targetRole);
      setResult(pipelineRes);

      if (lang === "am") {
        await translateAnswerToAm(pipelineRes, controller.signal);
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        setError(t("guide_err_cancelled"));
      } else {
        setError(err instanceof Error ? err.message : t("guide_err_generic"));
      }
    } finally {
      setLoading(false);
      setSwitchingRole(false);
    }
  };

  const syncModelFromWizard = (): AdaptiveUserModel => {
    const activeSituations: Situation[] =
      situations.length > 0 ? situations : ["other"];
    const synced: AdaptiveUserModel = {
      ...userModel,
      role: { value: role, source: "stated by user", confidence: 1.0 },
      work_type: { value: workType, source: "stated by user", confidence: 1.0 },
      contract_type: {
        value: contractType,
        source: "stated by user",
        confidence: 1.0,
      },
      tenure: { value: tenure, source: "stated by user", confidence: 1.0 },
      situations: {
        value: activeSituations,
        source: "stated by user",
        confidence: 1.0,
      },
    };
    setUserModel(synced);
    return synced;
  };

  const handlePrimaryStep5 = () => {
    const q = (
      lang === "am" && translatedQuestion.trim() ? translatedQuestion : question
    ).trim();
    if (!q && !freeText.trim()) {
      setError(t("guide_err_empty_question"));
      return;
    }
    if (lang === "am" && !awaitingConfirm) {
      void translateQuestionForConfirm();
      return;
    }
    const synced = syncModelFromWizard();
    const fqs = getAdaptiveQuestions(synced, 3);
    if (fqs.length > 0 && !showFollowups) {
      setFollowupQuestions(fqs);
      setFollowupAnswers({});
      setShowFollowups(true);
      setError(null);
      return;
    }
    void submitQuery(role, false, undefined, undefined, synced);
  };

  const handleConfirmFollowups = () => {
    const synced = syncModelFromWizard();
    const { model: updatedModel, factsLine } = applyAdaptiveAnswers(
      synced,
      followupAnswers
    );
    setUserModel(updatedModel);
    setRole(updatedModel.role.value);
    setWorkType(updatedModel.work_type.value);
    setContractType(updatedModel.contract_type.value);
    trackEvent(
      updatedModel.work_type.value !== synced.work_type.value
        ? "screening_applied"
        : "followup_applied",
      factsLine || updatedModel.work_type.value
    );
    const baseQ = (
      lang === "am" && translatedQuestion.trim() ? translatedQuestion : question
    ).trim();
    const finalQ = factsLine ? `${baseQ} (${factsLine})` : baseQ;
    setShowFollowups(false);
    void submitQuery(
      updatedModel.role.value,
      false,
      finalQ,
      undefined,
      updatedModel
    );
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    setLoading(false);
    setTranslatingQ(false);
    setTranslatingAnswer(false);
    setSwitchingRole(false);
  };

  const progressPct = Math.round((step / 5) * 100);
  const isBusy = loading || translatingQ;

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-10 space-y-6">
      {!result && (
        <div className="no-print space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            {t("guide_eyebrow")}
          </p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {t("guide_title")}
          </h1>
        </div>
      )}

      {/* 5-Step Wizard (hidden once result is ready so answer appears on screen 1) */}
      {!result && !showFollowups && (
        <div className="no-print rounded-xl bg-[var(--surface)] p-5 sm:p-6 space-y-6 border border-[var(--border)]">
          {/* Slim progress indicator */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--muted)]">
              <span>{t("guide_step_counter", { step })}</span>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setStep(n)}
                    aria-label={t("guide_step_counter", { step: n })}
                    className={`h-2 w-7 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                      n <= step ? "bg-[var(--accent)]" : "bg-[var(--border)]"
                    }`}
                  />
                ))}
              </div>
            </div>
            <div
              className="h-1 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full bg-[var(--accent)] transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">{t("guide_step1_title")}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {(["worker", "employer"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setRole(r);
                      setStep(2);
                    }}
                    className={`min-h-[72px] rounded-xl border p-4 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                      role === r
                        ? "border-[var(--accent)] bg-[var(--accent)]/10"
                        : "border-[var(--border)] hover:bg-[var(--surface-muted)]"
                    }`}
                  >
                    <div className="text-base font-semibold">
                      {r === "worker"
                        ? t("guide_role_worker")
                        : t("guide_role_employer")}
                    </div>
                    <div className="mt-1 text-sm text-[var(--muted)]">
                      {r === "worker"
                        ? t("guide_role_worker_desc")
                        : t("guide_role_employer_desc")}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">
                  {t("guide_step2_title")}
                </h2>
                <button
                  type="button"
                  aria-expanded={showWorkHints}
                  onClick={() => setShowWorkHints((v) => !v)}
                  className="min-h-[36px] shrink-0 text-xs font-semibold text-[var(--accent)] underline"
                >
                  {t("guide_not_sure")}
                </button>
              </div>
              {showWorkHints && (
                <p className="rounded-lg bg-[var(--surface-muted)] px-3 py-2 text-sm text-[var(--muted)]">
                  {t("guide_step2_help")}
                </p>
              )}
              <div className="grid gap-2.5">
                {WORK_TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setWorkType(opt.value);
                      setStep(3);
                    }}
                    className={`min-h-[52px] rounded-lg border px-4 py-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                      workType === opt.value
                        ? "border-[var(--accent)] bg-[var(--accent)]/10"
                        : "border-[var(--border)] hover:bg-[var(--surface-muted)]"
                    }`}
                  >
                    <div className="text-sm font-medium">{t(opt.labelKey)}</div>
                    {showWorkHints && (
                      <div className="mt-0.5 text-xs text-[var(--muted)]">
                        {t(opt.hintKey)}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">{t("guide_step3_title")}</h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {CONTRACT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setContractType(opt.value);
                      setStep(4);
                    }}
                    className={`min-h-[52px] rounded-lg border px-4 py-3 text-left text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                      contractType === opt.value
                        ? "border-[var(--accent)] bg-[var(--accent)]/10"
                        : "border-[var(--border)] hover:bg-[var(--surface-muted)]"
                    }`}
                  >
                    {t(opt.labelKey)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">{t("guide_step4_title")}</h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {TENURE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setTenure(opt.value);
                      setStep(5);
                    }}
                    className={`min-h-[52px] rounded-lg border px-4 py-3 text-left text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                      tenure === opt.value
                        ? "border-[var(--accent)] bg-[var(--accent)]/10"
                        : "border-[var(--border)] hover:bg-[var(--surface-muted)]"
                    }`}
                  >
                    {t(opt.labelKey)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold">
                  {t("guide_step5_title")}
                </h2>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {t("guide_situations_label")}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {SITUATION_OPTIONS.map((opt) => {
                    const selected = situations.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggleSituation(opt.value)}
                        className={`min-h-[44px] rounded-full border px-3.5 py-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                          selected
                            ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                            : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--foreground)]"
                        }`}
                      >
                        {t(opt.labelKey)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {!awaitingConfirm ? (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="question-input"
                      className="block text-sm font-semibold text-[var(--foreground)]"
                    >
                      {t("guide_question_label")}
                    </label>
                    <textarea
                      id="question-input"
                      rows={3}
                      value={question}
                      onChange={(e) => {
                        setQuestion(e.target.value);
                        setAwaitingConfirm(false);
                      }}
                      placeholder={t("guide_question_placeholder")}
                      className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-base focus:border-[var(--accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="freetext-input"
                      className="block text-xs font-medium text-[var(--muted)]"
                    >
                      {t("guide_free_text_label")}
                    </label>
                    <input
                      id="freetext-input"
                      type="text"
                      value={freeText}
                      onChange={(e) => {
                        setFreeText(e.target.value);
                        setAwaitingConfirm(false);
                      }}
                      placeholder={t("guide_free_text_placeholder")}
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    />
                  </div>

                  <p className="text-xs text-[var(--muted)]">
                    {t("privacy_notice_short")}{" "}
                    <button
                      type="button"
                      aria-expanded={showPrivacyDetails}
                      onClick={() => setShowPrivacyDetails((v) => !v)}
                      className="font-semibold text-[var(--accent)] underline"
                    >
                      {t("guide_details")}
                    </button>
                  </p>
                  {showPrivacyDetails && (
                    <p className="rounded-lg bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--foreground)]">
                      {t("privacy_notice_api")} {t("privacy_notice_browser")}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-4 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/5 p-4">
                  <div>
                    <p className="text-xs font-semibold text-[var(--muted)]">
                      {t("guide_original_am_label")}
                    </p>
                    <p className="mt-1 rounded-lg bg-[var(--surface)] px-3 py-2 text-sm">
                      {question}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="translated-question-input"
                      className="block text-xs font-semibold text-[var(--accent)]"
                    >
                      {t("guide_translated_confirm_label")}
                    </label>
                    <textarea
                      id="translated-question-input"
                      lang="en"
                      rows={3}
                      value={translatedQuestion}
                      onChange={(e) => setTranslatedQuestion(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    />
                  </div>

                  {freeText.trim() && (
                    <div>
                      <label
                        htmlFor="translated-freetext-input"
                        className="block text-xs font-semibold text-[var(--accent)]"
                      >
                        {t("guide_translated_freetext_label")}
                      </label>
                      <input
                        id="translated-freetext-input"
                        lang="en"
                        type="text"
                        value={translatedFreeText}
                        onChange={(e) => setTranslatedFreeText(e.target.value)}
                        className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setAwaitingConfirm(false)}
                    className="min-h-[40px] rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
                  >
                    {t("guide_edit_am_btn")}
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="min-h-[44px] rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--muted)] transition-colors hover:text-[var(--foreground)] disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              {t("guide_btn_back")}
            </button>

            {step < 5 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(5, s + 1))}
                className="min-h-[44px] rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {t("guide_btn_next")}
              </button>
            ) : isBusy ? (
              <button
                type="button"
                onClick={handleCancel}
                className="min-h-[44px] rounded-lg border border-rose-400 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
              >
                {t("guide_btn_cancel")}
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePrimaryStep5}
                className="min-h-[44px] rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {lang === "am"
                  ? awaitingConfirm
                    ? t("guide_confirm_run_btn")
                    : t("guide_translate_btn")
                  : t("guide_btn_submit")}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Adaptive Follow-up / Screening Questions (at most 3, each skippable) */}
      {!result && showFollowups && !isBusy && (
        <div
          id="adapt-followups"
          data-adapt-followups="true"
          className="no-print rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5"
        >
          <h2 className="text-lg font-bold">{t("adapt_followup_title")}</h2>
          <div className="space-y-4">
            {followupQuestions.map((fq) => (
              <div
                key={fq.id}
                className="rounded-lg bg-[var(--surface-muted)]/60 p-4 space-y-2.5"
              >
                <p lang="en" className="text-sm font-semibold text-[var(--foreground)]">
                  {fq.question_en}
                </p>
                <p lang="en" className="text-xs text-[var(--muted)]">
                  {fq.why_en}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {fq.type === "yes_no" ? (
                    (["yes", "no", "skip"] as const).map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() =>
                          setFollowupAnswers((prev) => ({ ...prev, [fq.id]: val }))
                        }
                        className={`min-h-[40px] rounded-md border px-3.5 py-1.5 text-xs font-semibold ${
                          followupAnswers[fq.id] === val
                            ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                            : "border-[var(--border)] bg-[var(--surface)]"
                        }`}
                      >
                        {val === "yes"
                          ? t("adapt_followup_yes")
                          : val === "no"
                          ? t("adapt_followup_no")
                          : t("adapt_followup_skip")}
                      </button>
                    ))
                  ) : (
                    <>
                      {(fq.options ?? []).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          lang="en"
                          onClick={() =>
                            setFollowupAnswers((prev) => ({
                              ...prev,
                              [fq.id]: opt.value,
                            }))
                          }
                          className={`min-h-[40px] rounded-md border px-3.5 py-1.5 text-xs font-semibold ${
                            followupAnswers[fq.id] === opt.value
                              ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                              : "border-[var(--border)] bg-[var(--surface)]"
                          }`}
                        >
                          {opt.label_en}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          setFollowupAnswers((prev) => ({
                            ...prev,
                            [fq.id]: "skip",
                          }))
                        }
                        className={`min-h-[40px] rounded-md border px-3.5 py-1.5 text-xs font-semibold ${
                          followupAnswers[fq.id] === "skip"
                            ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                            : "border-[var(--border)] bg-[var(--surface)]"
                        }`}
                      >
                        {t("adapt_followup_skip")}
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              onClick={() => setShowFollowups(false)}
              className="min-h-[44px] rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--muted)]"
            >
              {t("guide_btn_back")}
            </button>
            <button
              id="adapt-followup-submit"
              type="button"
              onClick={handleConfirmFollowups}
              className="min-h-[44px] rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              {t("adapt_followup_continue")}
            </button>
          </div>
        </div>
      )}

      {isBusy && (
        <div
          className="no-print rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
          aria-busy="true"
        >
          <p className="text-sm font-medium text-[var(--muted)]">
            {translatingQ ? t("guide_translating_msg") : t("guide_loading_msg")}
          </p>
          <div className="h-4 w-2/3 animate-pulse rounded bg-[var(--surface-muted)]" />
          <div className="h-24 w-full animate-pulse rounded-lg bg-[var(--surface-muted)]" />
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="no-print rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {result && !isBusy && (
        <ResultView
          result={result}
          role={role}
          switchingRole={switchingRole}
          amTranslation={amTranslation}
          translatingAnswer={translatingAnswer}
          onSwitchRole={(nextRole) => {
            updateExplicit("role", nextRole);
            void submitQuery(nextRole, true);
          }}
          onRerunWithModel={() => {
            setRole(userModel.role.value);
            setWorkType(userModel.work_type.value);
            setContractType(userModel.contract_type.value);
            setTenure(userModel.tenure.value);
            trackEvent("profile_edited", `${userModel.role.value}/${userModel.work_type.value}`);
            void submitQuery(
              userModel.role.value,
              false,
              undefined,
              undefined,
              userModel
            );
          }}
          onClearSession={() => {
            clearAllSession();
            setResult(null);
            setShowFollowups(false);
            setAwaitingConfirm(false);
            setQuestion("");
            setFreeText("");
            setTranslatedQuestion("");
            setTranslatedFreeText("");
            setError(null);
            setStep(1);
          }}
          onOpenEvidence={(article, sub, tab) => {
            setEvidenceTarget({ article, sub, tab: tab ?? "text" });
            fetch(`/api/article/${article}`)
              .then((r) => (r.ok ? r.json() : null))
              .then((d) =>
                trackArticle(article, d?.chapter_display ?? d?.chapter ?? null)
              )
              .catch(() => trackArticle(article, null));
          }}
          onAskAnother={() => {
            setResult(null);
            setShowFollowups(false);
            setAwaitingConfirm(false);
            setError(null);
            setStep(1);
          }}
        />
      )}

      <EvidenceDrawer
        articleNumber={evidenceTarget?.article ?? null}
        highlightSubArticle={evidenceTarget?.sub}
        initialTab={evidenceTarget?.tab ?? "text"}
        onClose={() => setEvidenceTarget(null)}
      />
    </div>
  );
}
