"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useT } from "@/i18n/context";

interface EvalResponse {
  available: boolean;
  summary?: Record<string, string>[];
  byTopic?: Record<string, string>[];
  ablation?: Record<string, string>[];
  perScenario?: Record<string, string>[];
  scenarios?: {
    id: string;
    split: string;
    topic: string;
    question: string;
    gold_articles: number[];
    applies: string;
  }[];
  rawOutputs?: Record<
    string,
    Record<
      string,
      {
        answer?: {
          applies: string;
          summary: string;
          key_points: { claim: string; article: number; quote: string }[];
        };
        verifier_report?: {
          total_citations: number;
          passed_citations: number;
          failed_citations: number;
          details: { kind: string; index: number; article: number; passed: boolean; reasons: string[] }[];
        };
      }
    >
  >;
}

export default function EvaluationPage() {
  const { t } = useT();
  const [data, setData] = useState<EvalResponse | null>(null);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>("");
  const [labelScope, setLabelScope] = useState<"all" | "checked" | "human_verified">("all");

  useEffect(() => {
    fetch("/api/evaluation")
      .then((r) => r.json())
      .then((d: EvalResponse) => {
        setData(d);
        if (d.scenarios && d.scenarios.length > 0) {
          setSelectedScenarioId(d.scenarios[0].id);
        }
      })
      .catch(() => setData({ available: false }));
  }, []);

  if (!data) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-4">
        <div className="h-6 w-48 animate-pulse rounded bg-[var(--surface-muted)]" />
        <div className="h-40 w-full animate-pulse rounded-xl bg-[var(--surface-muted)]" />
      </div>
    );
  }

  if (!data.available || !data.summary || data.summary.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center space-y-2">
          <h1 className="text-xl font-bold">{t("eval_title")}</h1>
          <p className="text-sm text-[var(--muted)]">
            {t("eval_empty_state")}
          </p>
        </div>
      </div>
    );
  }

  const scopedSummary = data.summary.filter(
    (r) =>
      r.label_scope === undefined ||
      r.label_scope === labelScope ||
      (labelScope === "all" && r.label_scope === "all_labeled")
  );
  const allSummary = scopedSummary.filter((r) => r.split === "all");

  const ablationChartData = (data.ablation ?? [])
    .filter(
      (r) =>
        r.label_scope === undefined ||
        r.label_scope === labelScope ||
        (labelScope === "all" && r.label_scope === "all_labeled")
    )
    .map((r) => ({
      method: r.method,
      "Recall@5": Number(r.recall_at_5),
      "Hit@1": Number(r.hit_at_1),
    }));

  const scopedByTopic = (data.byTopic ?? []).filter(
    (r) =>
      r.label_scope === undefined ||
      r.label_scope === labelScope ||
      (labelScope === "all" && r.label_scope === "all_labeled")
  );
  const topics = Array.from(new Set(scopedByTopic.map((r) => r.topic)));
  const topicChartData = topics.map((t) => {
    const row: Record<string, string | number> = { topic: t };
    for (const v of ["v1", "v2", "v3"]) {
      const m = scopedByTopic.find((r) => r.topic === t && r.version === v);
      row[v.toUpperCase()] = m ? Number(m.article_hit) : 0;
    }
    return row;
  });

  const summaryChartData = allSummary.map((r) => ({
    version: r.version,
    "Article Hit": Number(r.article_hit_mean),
    Recall: Number(r.recall_mean),
    Precision: Number(r.precision_mean),
    "Applicability Acc": Number(r.applicability_mean),
    Fabricated: Number(r.fabricated_mean),
  }));

  const sampleN = allSummary[0]?.n ?? "0";
  const selectedRaw = data.rawOutputs?.[selectedScenarioId];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            {t("eval_eyebrow")}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            {t("eval_title")}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {t("eval_subtitle")}
          </p>
          <p className="mt-2 max-w-2xl text-sm text-[var(--foreground)]">
            {t("eval_plain_summary", { n: sampleN })}
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs">
          {(
            [
              ["all", t("eval_scope_all")],
              ["checked", t("eval_scope_checked")],
              ["human_verified", t("eval_scope_human")],
            ] as const
          ).map(([sc, label]) => (
            <button
              key={sc}
              type="button"
              onClick={() => setLabelScope(sc)}
              className={`min-h-[34px] rounded-md px-2.5 py-1.5 font-medium ${
                labelScope === sc
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mt-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
          {t("eval_small_n_note", { n: sampleN })}
        </p>
      </div>

      {/* Summary Table with CIs */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 overflow-x-auto">
        <h2 className="text-base font-semibold mb-3">
          Summary Metrics (with 95% Bootstrap CIs)
        </h2>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border)] text-[var(--muted)]">
            <tr>
              <th className="py-2 pr-3">Split / Version</th>
              <th className="py-2 pr-3">n</th>
              <th className="py-2 pr-3">Article Hit (95% CI)</th>
              <th className="py-2 pr-3">Recall (95% CI)</th>
              <th className="py-2 pr-3">Precision (95% CI)</th>
              <th className="py-2 pr-3">Fabricated (95% CI)</th>
              <th className="py-2 pr-3">Applicability</th>
              <th className="py-2">Removed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {scopedSummary.map((r, i) => (
              <tr key={i}>
                <td className="py-2 pr-3 font-mono font-semibold">
                  {r.split} / {r.version}
                </td>
                <td className="py-2 pr-3">{r.n}</td>
                <td className="py-2 pr-3">
                  {r.article_hit_mean} ({r.article_hit_ci_low}–
                  {r.article_hit_ci_high})
                </td>
                <td className="py-2 pr-3">
                  {r.recall_mean} ({r.recall_ci_low}–{r.recall_ci_high})
                </td>
                <td className="py-2 pr-3">
                  {r.precision_mean} ({r.precision_ci_low}–{r.precision_ci_high})
                </td>
                <td className="py-2 pr-3">
                  {r.fabricated_mean} ({r.fabricated_ci_low}–
                  {r.fabricated_ci_high})
                </td>
                <td className="py-2 pr-3">{r.applicability_mean}</td>
                <td className="py-2">{r.removed_by_verifier_total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-sm font-semibold mb-4">Main Metrics by Version</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summaryChartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="version" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 1]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Article Hit" fill="#0f766e" />
                <Bar dataKey="Recall" fill="#14b8a6" />
                <Bar dataKey="Applicability Acc" fill="#0284c7" />
                <Bar dataKey="Fabricated" fill="#e11d48" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-sm font-semibold mb-4">
            Retrieval Ablation (No Generation)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ablationChartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="method" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 1]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Recall@5" fill="#0f766e" />
                <Bar dataKey="Hit@1" fill="#0284c7" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-sm font-semibold mb-4">
          Article Hit Accuracy by Topic
        </h2>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topicChartData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="topic" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 1]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="V1" fill="#94a3b8" />
              <Bar dataKey="V2" fill="#0284c7" />
              <Bar dataKey="V3" fill="#0f766e" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Scenario Table & Side-by-Side Viewer */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <h2 className="text-base font-semibold">
          Scenarios &amp; Side-by-Side Answer Viewer
        </h2>
        <div className="flex flex-wrap gap-2">
          {(data.scenarios ?? []).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedScenarioId(s.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                selectedScenarioId === s.id
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-[var(--surface-muted)]"
              }`}
            >
              {s.id} ({s.topic})
            </button>
          ))}
        </div>

        {selectedRaw && (
          <div className="grid gap-4 lg:grid-cols-3">
            {(["v1", "v2", "v3"] as const).map((v) => {
              const entry = selectedRaw[v];
              const failedIndices = new Set(
                (entry?.verifier_report?.details ?? [])
                  .filter((d) => d.kind === "key_point" && !d.passed)
                  .map((d) => d.index)
              );

              return (
                <div
                  key={v}
                  className="rounded-lg border border-[var(--border)] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold uppercase text-[var(--accent)]">
                      {v}
                    </span>
                    <span className="text-[11px] text-[var(--muted)]">
                      Passed: {entry?.verifier_report?.passed_citations ?? 0}/
                      {entry?.verifier_report?.total_citations ?? 0}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed">
                    {entry?.answer?.summary}
                  </p>
                  <ul className="space-y-2">
                    {(entry?.answer?.key_points ?? []).map((kp, idx) => {
                      const failed = failedIndices.has(idx);
                      return (
                        <li
                          key={idx}
                          className={`rounded border p-2 text-[11px] ${
                            failed
                              ? "border-rose-400 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                              : "border-[var(--border)] bg-[var(--surface-muted)]"
                          }`}
                        >
                          <div className="font-mono font-semibold">
                            Art. {kp.article}{" "}
                            {failed && "· FAILED VERIFICATION"}
                          </div>
                          <div className="mt-1 italic">&ldquo;{kp.quote}&rdquo;</div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
