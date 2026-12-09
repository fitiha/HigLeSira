"use client";

import { useEffect, useMemo, useState } from "react";
import { PdfPageViewer } from "@/components/PdfPageViewer";
import { useT } from "@/i18n/context";
import type { PipelineResult } from "@/lib/generate";
import type { PageDimension, PdfRegion } from "@/lib/locations";
import type { Role } from "@/lib/profile";
import type {
  TranslatableAnswerPayload,
  TranslationGuardStats,
} from "@/lib/translationGuard";

interface ResultViewProps {
  result: PipelineResult;
  role: Role;
  switchingRole: boolean;
  amTranslation?: {
    translated: TranslatableAnswerPayload;
    stats: TranslationGuardStats;
  } | null;
  translatingAnswer?: boolean;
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
          if (dow !== 0) added += 1;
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

  const monthMatch = q.match(/\b(\d+|one|two|three|six)\s+months?\b/);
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

function BannerIcon({ applies }: { applies: "yes" | "unclear" | "no" }) {
  if (applies === "yes") {
    return (
      <svg
        className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-300"
        viewBox="0 0 20 20"
        fill="currentColor"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
          clipRule="evenodd"
        />
      </svg>
    );
  }
  if (applies === "unclear") {
    return (
      <svg
        className="h-5 w-5 shrink-0 text-amber-800 dark:text-amber-300"
        viewBox="0 0 20 20"
        fill="currentColor"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 9a1 1 0 100-2 1 1 0 000 2z"
          clipRule="evenodd"
        />
      </svg>
    );
  }
  return (
    <svg
      className="h-5 w-5 shrink-0 text-rose-700 dark:text-rose-300"
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export function ResultView({
  result,
  role,
  switchingRole,
  amTranslation,
  translatingAnswer = false,
  onSwitchRole,
  onOpenEvidence,
}: ResultViewProps) {
  const { lang, t } = useT();
  const [eventDate, setEventDate] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportIssue, setReportIssue] = useState("Incorrect citation");
  const [copied, setCopied] = useState(false);
  const [showEnglishOriginal, setShowEnglishOriginal] = useState(false);

  const {
    answer,
    verifier_report,
    has_unreviewed_rules,
    has_auto_checked_only_rules,
    has_partly_supported_rules,
    rules_used,
  } = result;
  const isApplicable = answer.applies === "yes";

  const useAmAnswer =
    lang === "am" && Boolean(amTranslation) && !showEnglishOriginal;
  const fallbackSet = new Set(amTranslation?.stats.fallbackFields ?? []);

  const getFieldText = (
    key: string,
    enText: string,
    amText?: string
  ): { text: string; fieldLang: "en" | "am"; isFallback: boolean } => {
    if (!useAmAnswer || !amText) {
      return { text: enText, fieldLang: "en", isFallback: false };
    }
    if (fallbackSet.has(key)) {
      return { text: enText, fieldLang: "en", isFallback: true };
    }
    return { text: amText, fieldLang: "am", isFallback: false };
  };

  const summaryField = getFieldText(
    "summary",
    answer.summary,
    amTranslation?.translated.summary
  );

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
      ? "border-emerald-400 bg-emerald-50 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-100"
      : answer.applies === "unclear"
      ? "border-amber-400 bg-amber-50 text-amber-950 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-100"
      : "border-rose-400 bg-rose-50 text-rose-950 dark:border-rose-700 dark:bg-rose-950/50 dark:text-rose-100";

  const bannerTitle =
    answer.applies === "yes"
      ? t("banner_applies_yes")
      : answer.applies === "unclear"
      ? t("banner_applies_unclear")
      : t("banner_applies_no");

  const otherRole: Role = role === "worker" ? "employer" : "worker";

  const showBeyondPointers =
    answer.cannot_answer ||
    answer.confidence === "low" ||
    answer.applies === "unclear" ||
    answer.applies === "no" ||
    answer.summary.includes("Failed to parse structured JSON");

  const pointerArticles = useMemo(
    () =>
      Array.from(
        new Set([
          ...(result.retrieved_articles ?? []),
          ...answer.key_points.map((k) => k.article),
        ])
      ).slice(0, 3),
    [result.retrieved_articles, answer.key_points]
  );

  const [activePointerArt, setActivePointerArt] = useState<number | null>(
    pointerArticles[0] ?? null
  );
  const [pointerLocations, setPointerLocations] = useState<
    Record<
      number,
      {
        title: string;
        regions: PdfRegion[];
        pages: Record<string, PageDimension>;
        totalPages: number;
      }
    >
  >({});

  useEffect(() => {
    setActivePointerArt(pointerArticles[0] ?? null);
  }, [pointerArticles]);

  useEffect(() => {
    if (!showBeyondPointers || activePointerArt === null) return;
    if (pointerLocations[activePointerArt]) return;
    let cancelled = false;
    fetch(`/api/article/${activePointerArt}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d?.locations) {
          setPointerLocations((prev) => ({
            ...prev,
            [activePointerArt]: {
              title: d.title,
              ...d.locations,
            },
          }));
        }
      })
      .catch(() => {
        // ignore
      });
    return () => {
      cancelled = true;
    };
  }, [showBeyondPointers, activePointerArt, pointerLocations]);

  return (
    <div className="space-y-6 print:space-y-4">
      {lang === "am" && translatingAnswer && (
        <div className="no-print rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs text-[var(--muted)]">
          {t("result_translating_answer")}
        </div>
      )}

      {lang === "am" && amTranslation && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
          <span className="font-medium">{t("result_am_machine_warning")}</span>
          <button
            type="button"
            onClick={() => setShowEnglishOriginal((v) => !v)}
            className="min-h-[34px] shrink-0 rounded-lg border border-amber-400/60 bg-white/80 px-3 py-1 font-semibold text-amber-950 transition-colors hover:bg-white dark:bg-black/30 dark:text-amber-100"
          >
            {showEnglishOriginal
              ? t("result_show_amharic_btn")
              : t("result_show_english_btn")}
          </button>
        </div>
      )}

      {/* Applicability Banner */}
      <section className={`rounded-xl border p-5 ${bannerStyles}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <BannerIcon applies={answer.applies} />
            <h2 className="text-lg font-bold">{bannerTitle}</h2>
          </div>
          <span
            lang="en"
            className="rounded-full border border-current/30 px-2.5 py-0.5 text-xs font-semibold uppercase"
          >
            {answer.applies}
          </span>
        </div>
        <p lang={summaryField.fieldLang} className="mt-2.5 text-sm leading-relaxed">
          {summaryField.text}
        </p>
        {summaryField.isFallback && (
          <p className="mt-1 text-[11px] font-medium opacity-85">
            {t("result_field_fallback_notice")}
          </p>
        )}

        {!isApplicable && answer.key_points.length > 0 && (
          <div className="mt-4 space-y-2.5 border-t border-current/15 pt-3">
            <p className="text-xs text-current/80">
              {t("law_text_english_note")}
            </p>
            {answer.key_points.map((kp, i) => (
              <div
                key={i}
                lang="en"
                className="rounded-lg bg-white/75 p-3 text-xs text-neutral-900 dark:bg-black/30 dark:text-neutral-100"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenEvidence(kp.article, kp.sub_article)}
                    className="inline-flex min-h-[30px] items-center rounded-md bg-[var(--accent)] px-2.5 py-1 font-mono text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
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

      {isApplicable && (
        <>
          {/* Controls bar: Verification Badge, Role Switch, Print */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                {t("verification_badge", {
                  count: verifier_report.passed_citations,
                })}
              </div>
              <p className="text-xs text-[var(--muted)]">
                {t("verification_details", {
                  removed: verifier_report.removed_count,
                  nonLegal: verifier_report.non_legal_items,
                })}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={switchingRole}
                onClick={() => onSwitchRole(otherRole)}
                className="min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] transition-colors hover:border-[var(--accent)] disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {switchingRole
                  ? t("result_switching_role", { role: otherRole })
                  : otherRole === "employer"
                  ? t("result_switch_to_employer")
                  : t("result_switch_to_worker")}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[38px] rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {t("result_print_btn")}
              </button>
            </div>
          </div>

          {has_unreviewed_rules && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-950 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-200">
              {t("warning_unreviewed_rules")}
            </div>
          )}

          {!has_unreviewed_rules && has_auto_checked_only_rules && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
              {t("warning_auto_checked_rules")}
            </div>
          )}

          {has_partly_supported_rules && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
              {t("warning_partly_supported_rules")}
            </div>
          )}

          <p className="text-xs text-[var(--muted)]">
            {t("law_text_english_note")}
          </p>

          {/* Key Points with clickable article chips */}
          <section className="print-break-inside-avoid rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <h3 className="text-base font-semibold">
              {t("result_key_points_heading")}
            </h3>
            {answer.key_points.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">—</p>
            ) : (
              <ul className="space-y-3">
                {answer.key_points.map((kp, i) => {
                  const claimField = getFieldText(
                    `kp_${i}`,
                    kp.claim,
                    amTranslation?.translated.key_points_claims[i]
                  );
                  return (
                    <li
                      key={i}
                      className="rounded-lg border border-[var(--border)] p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex-1 space-y-1">
                          <p
                            lang={claimField.fieldLang}
                            className="text-sm font-medium text-[var(--foreground)]"
                          >
                            {claimField.text}
                          </p>
                          {claimField.isFallback && (
                            <p className="text-[11px] text-amber-700 dark:text-amber-300">
                              {t("result_field_fallback_notice")}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          lang="en"
                          onClick={() =>
                            onOpenEvidence(kp.article, kp.sub_article)
                          }
                          className="shrink-0 rounded-md bg-[var(--accent)]/12 px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                        >
                          {formatChipLabel(kp.article, kp.sub_article)}
                        </button>
                      </div>
                      <p
                        lang="en"
                        className="border-l-2 border-[var(--border)] pl-3 text-xs italic text-[var(--muted)]"
                      >
                        &ldquo;{kp.quote}&rdquo;
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Checklist */}
          <section className="print-break-inside-avoid rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-5">
            <h3 className="text-base font-semibold">
              {t("result_checklist_heading")}
            </h3>

            <div className="grid gap-5 md:grid-cols-3 print:grid-cols-3">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  {t("result_checklist_heading")}
                </h4>
                <ul className="mt-2 space-y-2 text-sm">
                  {answer.checklist.map((chk, idx) => {
                    const chkField = getFieldText(
                      `chk_${idx}`,
                      chk.item,
                      amTranslation?.translated.checklist_items[idx]
                    );
                    return (
                      <li
                        key={idx}
                        className="rounded-lg bg-[var(--surface-muted)] p-2.5 text-xs leading-relaxed"
                      >
                        <span lang={chkField.fieldLang}>{chkField.text}</span>
                        {chk.article ? (
                          <button
                            type="button"
                            lang="en"
                            onClick={() => onOpenEvidence(chk.article!)}
                            className="ml-1.5 inline-block font-mono font-semibold text-[var(--accent)] hover:underline"
                          >
                            [Art. {chk.article}]
                          </button>
                        ) : (
                          <span className="mt-1 block text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            {t("result_general_practice_badge")}
                          </span>
                        )}
                        {chkField.isFallback && (
                          <span className="mt-1 block text-[11px] text-amber-700 dark:text-amber-300">
                            {t("result_field_fallback_notice")}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  {t("result_who_to_approach_heading")}
                </h4>
                <ul className="mt-2 space-y-2 text-sm">
                  {answer.who_to_approach.map((w, idx) => {
                    const whoField = getFieldText(
                      `who_${idx}`,
                      w,
                      amTranslation?.translated.who_to_approach[idx]
                    );
                    return (
                      <li
                        key={idx}
                        className="rounded-lg bg-[var(--surface-muted)] p-2.5 text-xs leading-relaxed"
                      >
                        <span lang={whoField.fieldLang}>{whoField.text}</span>
                        {whoField.isFallback && (
                          <span className="mt-1 block text-[11px] text-amber-700 dark:text-amber-300">
                            {t("result_field_fallback_notice")}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  {t("result_deadlines_heading")}
                </h4>
                <ul className="mt-2 space-y-2 text-sm">
                  {answer.deadlines.map((d, idx) => {
                    const dlField = getFieldText(
                      `dl_${idx}`,
                      d.text,
                      amTranslation?.translated.deadlines_texts[idx]
                    );
                    return (
                      <li
                        key={idx}
                        className="rounded-lg bg-[var(--surface-muted)] p-2.5 text-xs leading-relaxed"
                      >
                        <span lang={dlField.fieldLang}>{dlField.text}</span>{" "}
                        <button
                          type="button"
                          lang="en"
                          onClick={() => onOpenEvidence(d.article)}
                          className="font-mono font-semibold text-[var(--accent)] hover:underline"
                        >
                          [Art. {d.article}]
                        </button>
                        {dlField.isFallback && (
                          <span className="mt-1 block text-[11px] text-amber-700 dark:text-amber-300">
                            {t("result_field_fallback_notice")}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </section>

          {/* Deadline Helper */}
          <section className="no-print rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold">
                  {t("result_deadline_helper_heading")}
                </h3>
                <p className="text-xs text-[var(--muted)]">
                  {t("result_deadline_helper_desc")}
                </p>
              </div>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                aria-label={t("result_deadline_event_label")}
                className="min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-sm"
              />
            </div>

            {eventDate && (
              <div className="space-y-2 pt-2">
                {(rules_used ?? [])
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
                        lang="en"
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
                  })}
              </div>
            )}
          </section>
        </>
      )}

      {/* Automatic "Beyond the explanation" highlighted PDF pointers */}
      {showBeyondPointers && pointerArticles.length > 0 && (
        <section className="no-print rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              {t("beyond_title")}
            </h3>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {t("beyond_subtitle")}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {pointerArticles.map((artNum) => (
              <button
                key={artNum}
                type="button"
                lang="en"
                onClick={() => setActivePointerArt(artNum)}
                className={`min-h-[34px] rounded-md border px-3 py-1 font-mono text-xs font-semibold transition-colors ${
                  activePointerArt === artNum
                    ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                    : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--foreground)] hover:border-[var(--accent)]"
                }`}
              >
                Art. {artNum}
                {pointerLocations[artNum]?.title
                  ? `: ${pointerLocations[artNum].title}`
                  : ""}
              </button>
            ))}
          </div>

          {activePointerArt !== null && pointerLocations[activePointerArt] && (
            <PdfPageViewer
              articleNumber={activePointerArt}
              regions={pointerLocations[activePointerArt].regions}
              pages={pointerLocations[activePointerArt].pages}
              totalPages={pointerLocations[activePointerArt].totalPages}
            />
          )}
        </section>
      )}

      {/* Local-only problem report */}
      <div className="no-print flex flex-col items-start gap-2 pt-1">
        <button
          type="button"
          onClick={() => setReportOpen((o) => !o)}
          className="text-xs font-medium text-[var(--muted)] underline hover:text-[var(--foreground)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
        >
          {t("result_report_btn")}
        </button>

        {reportOpen && (
          <div className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3 text-xs">
            <p className="font-semibold text-[var(--foreground)]">
              {t("result_report_title")}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label={t("result_report_issue_label")}
                value={reportIssue}
                onChange={(e) => setReportIssue(e.target.value)}
                className="min-h-[36px] rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs"
              >
                <option value="Incorrect citation">
                  {t("result_report_issue_citation")}
                </option>
                <option value="Missing article">
                  {t("result_report_issue_missing")}
                </option>
                <option value="Wrong applicability">
                  {t("result_report_issue_applicability")}
                </option>
                <option value="Other">{t("result_report_issue_other")}</option>
              </select>
              <button
                type="button"
                onClick={copyProblemReport}
                className="min-h-[36px] rounded-lg bg-[var(--accent)] px-3 py-1.5 font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                {copied ? t("result_report_copied") : t("result_report_copy")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
