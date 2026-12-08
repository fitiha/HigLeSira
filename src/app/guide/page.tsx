"use client";

import { useRef, useState } from "react";
import { EvidenceDrawer } from "@/components/EvidenceDrawer";
import { ResultView } from "@/components/ResultView";
import type { PipelineResult } from "@/lib/generate";
import type {
  ContractType,
  Role,
  Situation,
  Tenure,
  WorkType,
} from "@/lib/profile";

const WORK_TYPE_OPTIONS: { value: WorkType; label: string; hint: string }[] = [
  {
    value: "regular_employee",
    label: "Regular employee (private / enterprise)",
    hint: "Factory, shop, office, NGO, or private business worker",
  },
  {
    value: "household_or_private_service",
    label: "Household / domestic / private service",
    hint: "Housemaid, nanny, home guard, family driver, gardener",
  },
  {
    value: "managerial_employee",
    label: "Managerial employee",
    hint: "Has authority to hire, dismiss, or set management policy",
  },
  {
    value: "public_or_security_service_or_judge",
    label: "Civil servant, police, armed force, judge/prosecutor",
    hint: "Governed by special public or civil service laws",
  },
  {
    value: "independent_contractor",
    label: "Independent contractor / self-employed",
    hint: "Provides services at own business or professional responsibility",
  },
  {
    value: "trainee_or_education_contract",
    label: "Trainee or education contract",
    hint: "Student/training arrangement (other than formal apprentice)",
  },
  {
    value: "religious_or_charitable_org",
    label: "Religious or charitable organization",
    hint: "Employed by a church, mosque, or charity",
  },
  {
    value: "diplomatic_or_international_org",
    label: "Diplomatic mission or international organization",
    hint: "Embassy, UN agency, or international organization",
  },
  {
    value: "other_unsure",
    label: "Other / Not sure",
    hint: "We will check Article 2 & 3 applicability with you",
  },
];

const CONTRACT_OPTIONS: { value: ContractType; label: string }[] = [
  { value: "indefinite", label: "Indefinite (permanent)" },
  { value: "fixed_term", label: "Fixed-term (definite period)" },
  { value: "task_based", label: "Piecework / task-based" },
  { value: "probation", label: "On probation" },
  { value: "unsure", label: "Not sure" },
];

const TENURE_OPTIONS: { value: Tenure; label: string }[] = [
  { value: "under_3_months", label: "Under 3 months" },
  { value: "3_to_12_months", label: "3 to 12 months" },
  { value: "1_to_5_years", label: "1 to 5 years" },
  { value: "over_5_years", label: "Over 5 years" },
];

const SITUATION_OPTIONS: { value: Situation; label: string }[] = [
  { value: "dismissed", label: "Dismissed / fired" },
  { value: "unpaid_wages", label: "Unpaid wages" },
  { value: "overtime", label: "Overtime / hours" },
  { value: "leave", label: "Annual / sick / special leave" },
  { value: "resigning", label: "Resigning" },
  { value: "pregnancy_maternity", label: "Pregnancy / maternity" },
  { value: "injury", label: "Workplace injury" },
  { value: "other", label: "Other / coverage check" },
];

export default function GuidePage() {
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<Role>("worker");
  const [workType, setWorkType] = useState<WorkType>("regular_employee");
  const [contractType, setContractType] = useState<ContractType>("indefinite");
  const [tenure, setTenure] = useState<Tenure>("1_to_5_years");
  const [situations, setSituations] = useState<Situation[]>(["dismissed"]);
  const [freeText, setFreeText] = useState("");
  const [question, setQuestion] = useState("");

  const [loading, setLoading] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PipelineResult | null>(null);
  const [evidenceTarget, setEvidenceTarget] = useState<{
    article: number;
    sub?: string;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const toggleSituation = (s: Situation) => {
    setSituations((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  };

  const submitQuery = async (targetRole: Role, isSwitch = false) => {
    const activeSituations: Situation[] =
      situations.length > 0 ? situations : ["other"];
    const q = question.trim() || freeText.trim();
    if (!q) {
      setError("Please enter a question about your situation.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (isSwitch) setSwitchingRole(true);
    else setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          profile: {
            role: targetRole,
            work_type: workType,
            contract_type: contractType,
            tenure,
            situations: activeSituations,
            ...(freeText.trim() ? { free_text: freeText.trim() } : {}),
          },
          question: q,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Request failed.");
      }
      setRole(targetRole);
      setResult(data as PipelineResult);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        setError("Request cancelled.");
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again."
        );
      }
    } finally {
      setLoading(false);
      setSwitchingRole(false);
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    setLoading(false);
    setSwitchingRole(false);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-8">
      <div className="no-print">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
          Situation Guide
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Check your rights and obligations
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          5 quick steps · Your answers stay in your browser and are not stored
          on the server.
        </p>
      </div>

      {/* 5-Step Wizard */}
      <div className="no-print rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-6">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--muted)]">
          <span>Step {step} of 5</span>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setStep(n)}
                aria-label={`Go to step ${n}`}
                className={`h-2 w-8 rounded-full transition-colors ${
                  n <= step ? "bg-[var(--accent)]" : "bg-[var(--border)]"
                }`}
              />
            ))}
          </div>
        </div>

        {step === 1 && (
          <div className="space-y-3">
            <h2 className="text-base font-semibold">1. What is your role?</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {(["worker", "employer"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRole(r);
                    setStep(2);
                  }}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    role === r
                      ? "border-[var(--accent)] bg-[var(--accent)]/10"
                      : "border-[var(--border)] hover:bg-[var(--surface-muted)]"
                  }`}
                >
                  <div className="font-semibold capitalize">{r}</div>
                  <div className="mt-1 text-xs text-[var(--muted)]">
                    {r === "worker"
                      ? "I am an employee or job-holder checking my rights."
                      : "I am an employer or manager checking legal obligations."}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <h2 className="text-base font-semibold">
              2. What type of work is this?
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Not sure? Choose{" "}
              <span className="font-medium text-[var(--foreground)]">
                Other / Not sure
              </span>{" "}
              at the bottom and we will check Article 2 &amp; 3 coverage for
              you.
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {WORK_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setWorkType(opt.value);
                    setStep(3);
                  }}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    workType === opt.value
                      ? "border-[var(--accent)] bg-[var(--accent)]/10"
                      : "border-[var(--border)] hover:bg-[var(--surface-muted)]"
                  }`}
                >
                  <div className="text-sm font-medium">{opt.label}</div>
                  <div className="mt-0.5 text-xs text-[var(--muted)]">
                    {opt.hint}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <h2 className="text-base font-semibold">
              3. What kind of contract do you have?
            </h2>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {CONTRACT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setContractType(opt.value);
                    setStep(4);
                  }}
                  className={`rounded-lg border p-3 text-left text-sm font-medium transition-colors ${
                    contractType === opt.value
                      ? "border-[var(--accent)] bg-[var(--accent)]/10"
                      : "border-[var(--border)] hover:bg-[var(--surface-muted)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3">
            <h2 className="text-base font-semibold">
              4. How long has this employment lasted?
            </h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {TENURE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setTenure(opt.value);
                    setStep(5);
                  }}
                  className={`rounded-lg border p-3 text-left text-sm font-medium transition-colors ${
                    tenure === opt.value
                      ? "border-[var(--accent)] bg-[var(--accent)]/10"
                      : "border-[var(--border)] hover:bg-[var(--surface-muted)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold">
                5. Select your situation(s) and ask your question
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {SITUATION_OPTIONS.map((opt) => {
                  const selected = situations.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleSituation(opt.value)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                          : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--foreground)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
                Your question is sent to Google&apos;s Gemini API to generate the
                answer. Do not enter names, ID numbers, employer names or other
                identifying details.
              </p>
              <label
                htmlFor="question-input"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)]"
              >
                Your Question
              </label>
              <textarea
                id="question-input"
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g., My employer dismissed me without notice after 2 years. What are my rights and deadlines?"
                className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="freetext-input"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)]"
              >
                Extra context (optional)
              </label>
              <input
                id="freetext-input"
                type="text"
                value={freeText}
                onChange={(e) => setFreeText(e.target.value)}
                placeholder="Optional details about your contract or workplace"
                className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-xs font-semibold text-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-40"
          >
            Back
          </button>

          <div className="flex items-center gap-2">
            {step < 5 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(5, s + 1))}
                className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                Next
              </button>
            ) : loading ? (
              <button
                type="button"
                onClick={handleCancel}
                className="rounded-lg border border-rose-400 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
              >
                Cancel Request
              </button>
            ) : (
              <div className="flex flex-col items-end gap-1.5">
                <p className="text-[11px] text-[var(--muted)] text-right max-w-md">
                  Your question is sent to Google&apos;s Gemini API to generate
                  the answer. Do not enter names, ID numbers, employer names or
                  other identifying details.
                </p>
                <button
                  type="button"
                  onClick={() => submitQuery(role, false)}
                  className="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
                >
                  Check Law &amp; Citations
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {loading && (
        <div className="no-print rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-sm text-[var(--muted)]">
          Checking applicability, retrieving relevant articles, and verifying
          every citation…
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

      {result && !loading && (
        <ResultView
          result={result}
          role={role}
          switchingRole={switchingRole}
          onSwitchRole={(nextRole) => submitQuery(nextRole, true)}
          onOpenEvidence={(article, sub) =>
            setEvidenceTarget({ article, sub })
          }
        />
      )}

      <EvidenceDrawer
        articleNumber={evidenceTarget?.article ?? null}
        highlightSubArticle={evidenceTarget?.sub}
        onClose={() => setEvidenceTarget(null)}
      />
    </div>
  );
}
