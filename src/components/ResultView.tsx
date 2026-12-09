"use client";

import { useState } from "react";
import type { PipelineResult } from "@/lib/generate";
import type { Role } from "@/lib/profile";

interface ResultViewProps {
  result: PipelineResult;
  role: Role;
  switchingRole: boolean;
  onSwitchRole: (nextRole: Role) => void;
  onOpenEvidence: (article: number, subArticle?: string) => void;
}

function formatChipLabel(article: number, sub?: string): string {
  if (!sub) return `Art. ${article}`;
  const cleanSub = sub.replace(/[()/\s]+/g, "");
  if (cleanSub.startsWith(String(article))) {
    return `Art. ${sub}`;
  }
  return `Art. ${article}(${cleanSub})`;
}

function computeDeadlineFromQuote(
  eventDateStr: string,
  sourceQuote: string
): { dateStr: string; formula: string } | null {
  const base = new Date(`${eventDateStr}T00:00:00`);
  if (Number.isNaN(base.getTime())) return null;

  const q = sourceQuote.toLowerCase();
  const wordNums: Record<string, number> = {
    one: 1,
    two: 2,
    three: 3,
    six: 6,
    seven: 7,
    fifteen: 15,
    thirty: 30,
    sixty: 60,
    ninety: 90,
  };

  // Match explicit day counts (calendar/consecutive or working days)
  const dayMatch = q.match(
    /\b(\d+|one|two|three|six|seven|fifteen|thirty|sixty|ninety)\s+(?:consecutive\s+|working\s+)?days?\b/
  );
  if (dayMatch) {
    const rawN = dayMatch[1];
    const n = /^\d+$/.test(rawN) ? Number(rawN) : wordNums[rawN];
    if (n) {
      const isWorking = dayMatch[0].includes("working");
      const target = new Date(base);
      if (isWorking) {
        let added = 0;
        while (added < n) {
          target.setDate(target.getDate() + 1);
          const dow = target.getDay();
          if (dow !== 0) added += 1; // Sun off; working days approximation
        }
        return {
          dateStr: target.toISOString().slice(0, 10),
          formula: `+ ${n} working days (approx., excluding Sundays)`,
        };
      }
      target.setDate(target.getDate() + n);
      return {
        dateStr: target.toISOString().slice(0, 10),
        formula: `+ ${n} days`,
      };
    }
  }

  // Match explicit month counts
  const monthMatch = q.match(
    /\b(\d+|one|two|three|six)\s+months?\b/
  );
  if (monthMatch) {
    const rawN = monthMatch[1];
    const n = /^\d+$/.test(rawN) ? Number(rawN) : wordNums[rawN];
    if (n) {
      const target = new Date(base);
      target.setMonth(target.getMonth() + n);
      return {
        dateStr: target.toISOString().slice(0, 10),
        formula: `+ ${n} month(s)`,
      };
    }
  }

  // Match explicit year counts
  const yearMatch = q.match(/\b(\d+|one)\s+year\b/);
  if (yearMatch) {
    const rawN = yearMatch[1];
    const n = /^\d+$/.test(rawN) ? Number(rawN) : wordNums[rawN];
    if (n) {
      const target = new Date(base);
      target.setFullYear(target.getFullYear() + n);
      return {
        dateStr: target.toISOString().slice(0, 10),
        formula: `+ ${n} year`,
      };
    }
  }

  return null;
}

export function ResultView({
  result,
  role,
  switchingRole,
  onSwitchRole,
  onOpenEvidence,
}: ResultViewProps) {
  const [eventDate, setEventDate] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportIssue, setReportIssue] = useState("Incorrect citation");
  const [copied, setCopied] = useState(false);
  const {
    answer,
    verifier_report,
    has_unreviewed_rules,
    has_auto_checked_only_rules,
    has_partly_supported_rules,
    rules_used,
  } = result;
  const isApplicable = answer.applies === "yes";

  const copyProblemReport = async () => {
    const citedArticles = Array.from(
      new Set([
        ...answer.key_points.map((k) => k.article),
        ...answer.checklist
          .map((c) => c.article)
          .filter((a): a is number => typeof a === "number"),
        ...answer.deadlines.map((d) => d.article),
      ])
    );
    const payload = [
      `Issue type: ${reportIssue}`,
      `Role: ${role}`,
      `Applicability: ${answer.applies}`,
      `Cited articles: ${citedArticles.length > 0 ? citedArticles.join(", ") : "None"}`,
      `Verifier passed: ${verifier_report.passed_citations}/${verifier_report.total_citations} (removed: ${verifier_report.removed_count})`,
    ].join("\n");
    await navigator.clipboard.writeText(payload);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const bannerStyles =
    answer.applies === "yes"
      ? "border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100"
      : answer.applies === "unclear"
      ? "border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
      : "border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-100";

  const bannerTitle =
    answer.applies === "yes"
      ? "The law applies"
      : answer.applies === "unclear"
      ? "Unclear, check with the labour office"
      : "The law does not apply to this situation";

  const otherRole: Role = role === "worker" ? "employer" : "worker";

  return (
    <div className="space-y-6">
      {/* Applicability Banner */}
      <section className={`rounded-xl border p-5 ${bannerStyles}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">{bannerTitle}</h2>
          <span className="rounded-full border border-current/25 px-2.5 py-0.5 text-xs font-medium uppercase">
            {answer.applies}
          </span>
        </div>
        <p className="mt-2 text-sm leading-relaxed">{answer.summary}</p>

        {!isApplicable && answer.key_points.length > 0 && (
          <div className="mt-4 space-y-2 border-t border-current/15 pt-3">
            <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
              Quoted Provisions
            </p>
            {answer.key_points.map((kp, i) => (
              <div
                key={i}
                className="rounded-lg bg-white/60 p-3 text-xs dark:bg-black/25"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenEvidence(kp.article, kp.sub_article)}
                    className="inline-flex items-center rounded-md bg-[var(--accent)] px-2 py-0.5 font-mono text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
                  >
                    {formatChipLabel(kp.article, kp.sub_article)}
                  </button>
                </div>
                <p className="mt-1.5 italic leading-relaxed">
                  &ldquo;{kp.quote}&rdquo;
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* For non-"applies" results, do NOT show rights advice, checklists, or deadlines */}
      {isApplicable && (
        <>
          {/* Controls bar: Verification Badge, Role Switch, Print */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                All {verifier_report.passed_citations} citations checked against
                the law text
              </div>
              <p className="text-xs text-[var(--muted)]">
                Removed by verifier: {verifier_report.removed_count} · Non-legal
                items: {verifier_report.non_legal_items}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={switchingRole}
                onClick={() => onSwitchRole(otherRole)}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] hover:border-[var(--accent)] disabled:opacity-50"
              >
                {switchingRole
                  ? "Switching role…"
                  : `View as ${otherRole === "employer" ? "Employer" : "Worker"}`}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                Print / Save as PDF
              </button>
            </div>
          </div>

          {has_unreviewed_rules && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-950 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-200">
              <span className="font-semibold">
                Contains unreviewed rules:
              </span>{" "}
              Some rules used in this response have not yet been checked or
              reviewed. Verify directly against the cited articles.
            </div>
          )}

          {!has_unreviewed_rules && has_auto_checked_only_rules && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
              <span className="font-semibold">
                Checked automatically, not yet reviewed by a person:
              </span>{" "}
              The matching time-limit or checklist rules were checked
              automatically against the law text and are awaiting human review.
            </div>
          )}

          {has_partly_supported_rules && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
              <span className="font-semibold">
                Partly supported rule included:
              </span>{" "}
              At least one matched rule was flagged as partly supported during
              automated verification; check the cited article text directly.
            </div>
          )}

          {/* Key Points with clickable article chips */}
          <section className="print-break-inside-avoid rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <h3 className="text-base font-semibold">
              Key Points ({role === "worker" ? "Worker Rights" : "Employer Obligations"})
            </h3>
            {answer.key_points.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">
                No verified citations were available for this question.
              </p>
            ) : (
              <ul className="space-y-3">
                {answer.key_points.map((kp, i) => (
                  <li
                    key={i}
                    className="rounded-lg border border-[var(--border)] p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="text-sm font-medium text-[var(--foreground)]">
                        {kp.claim}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenEvidence(kp.article, kp.sub_article)
                        }
                        className="shrink-0 rounded-md bg-[var(--accent)]/12 px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white transition-colors"
                      >
                        {formatChipLabel(kp.article, kp.sub_article)}
                      </button>
                    </div>
                    <p className="border-l-2 border-[var(--border)] pl-3 text-xs italic text-[var(--muted)]">
                      &ldquo;{kp.quote}&rdquo;
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Checklist grouped into What to document, Who to approach, Deadlines */}
          <section className="print-break-inside-avoid rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-5">
            <h3 className="text-base font-semibold">Action Checklist</h3>

            <div className="grid gap-5 md:grid-cols-3">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  What to Document
                </h4>
                <ul className="mt-2 space-y-2 text-sm">
                  {answer.checklist.length === 0 ? (
                    <li className="text-xs text-[var(--muted)]">
                      No specific checklist items returned.
                    </li>
                  ) : (
                    answer.checklist.map((chk, idx) => (
                      <li
                        key={idx}
                        className="rounded-lg bg-[var(--surface-muted)] p-2.5 text-xs leading-relaxed"
                      >
                        <span>{chk.item}</span>
                        {chk.article ? (
                          <button
                            type="button"
                            onClick={() => onOpenEvidence(chk.article!)}
                            className="ml-1.5 inline-block font-mono font-semibold text-[var(--accent)] hover:underline"
                          >
                            [Art. {chk.article}]
                          </button>
                        ) : (
                          <span className="mt-1 block text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            General practice, not stated in the law
                          </span>
                        )}
                      </li>
                    ))
                  )}
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Who to Approach
                </h4>
                <ul className="mt-2 space-y-2 text-sm">
                  {answer.who_to_approach.length === 0 ? (
                    <li className="text-xs text-[var(--muted)]">
                      Check with your local labour office.
                    </li>
                  ) : (
                    answer.who_to_approach.map((w, idx) => (
                      <li
                        key={idx}
                        className="rounded-lg bg-[var(--surface-muted)] p-2.5 text-xs leading-relaxed"
                      >
                        {w}
                      </li>
                    ))
                  )}
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Deadlines
                </h4>
                <ul className="mt-2 space-y-2 text-sm">
                  {answer.deadlines.length === 0 ? (
                    <li className="text-xs text-[var(--muted)]">
                      No deadlines cited for this query.
                    </li>
                  ) : (
                    answer.deadlines.map((d, idx) => (
                      <li
                        key={idx}
                        className="rounded-lg bg-[var(--surface-muted)] p-2.5 text-xs leading-relaxed"
                      >
                        <span>{d.text}</span>{" "}
                        <button
                          type="button"
                          onClick={() => onOpenEvidence(d.article)}
                          className="font-mono font-semibold text-[var(--accent)] hover:underline"
                        >
                          [Art. {d.article}]
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>
          </section>

          {/* Deadline Helper */}
          <section className="no-print rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold">Deadline Helper</h3>
                <p className="text-xs text-[var(--muted)]">
                  Enter an event date (e.g. termination or due date). Exact
                  dates are computed only for verified rules with explicit
                  numerical periods; unverified or non-numerical rules link to
                  the article.
                </p>
              </div>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                aria-label="Event date for deadline calculation"
                className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-sm"
              />
            </div>

            {eventDate && (
              <div className="space-y-2 pt-2">
                {(rules_used ?? []).filter((r) => r.id.startsWith("tl_")).length ===
                0 ? (
                  <p className="text-xs text-[var(--muted)]">
                    No time-limit rules matched this scenario.
                  </p>
                ) : (
                  (rules_used ?? [])
                    .filter((r) => r.id.startsWith("tl_"))
                    .map((r) => {
                      const canCompute =
                        r.verified_level === "auto_checked" ||
                        r.verified_level === "human_verified";
                      const computed = canCompute
                        ? computeDeadlineFromQuote(eventDate, r.source_quote)
                        : null;
                      return (
                        <div
                          key={r.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-semibold">{r.outcome}</span>{" "}
                            <span className="text-[var(--muted)]">
                              — {r.article_refs.join(", ")}
                            </span>
                            {computed && (
                              <span className="ml-2 font-mono text-[var(--accent)]">
                                ({computed.formula} → {computed.dateStr})
                              </span>
                            )}
                          </div>
                          <span className="font-medium text-amber-700 dark:text-amber-300">
                            {computed
                              ? r.verified_level === "human_verified"
                                ? "Human verified"
                                : "Auto-checked"
                              : `See ${r.article_refs[0]}`}
                          </span>
                        </div>
                      );
                    })
                )}
              </div>
            )}
          </section>
        </>
      )}

      {/* Local-only problem report (never includes free text) */}
      <div className="no-print flex flex-col items-start gap-2 pt-1">
        <button
          type="button"
          onClick={() => setReportOpen((o) => !o)}
          className="text-xs font-medium text-[var(--muted)] underline hover:text-[var(--foreground)]"
        >
          Report a problem with this answer
        </button>

        {reportOpen && (
          <div className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3 text-xs">
            <p className="font-semibold text-[var(--foreground)]">
              Local-only issue summary (never copies your question or free text)
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Problem category"
                value={reportIssue}
                onChange={(e) => setReportIssue(e.target.value)}
                className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs"
              >
                <option value="Incorrect citation">Incorrect citation</option>
                <option value="Missing article">Missing article</option>
                <option value="Wrong applicability">Wrong applicability</option>
                <option value="Other">Other</option>
              </select>
              <button
                type="button"
                onClick={copyProblemReport}
                className="rounded-lg bg-[var(--accent)] px-3 py-1.5 font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                {copied
                  ? "Copied category & cited articles!"
                  : "Copy category & cited articles"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
