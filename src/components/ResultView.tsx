"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useAdaptive } from "@/adapt/AdaptiveContext";
import type { RelatedArticleItem } from "@/adapt/related";
import {
  getAccordionOrder,
  getRepeatedChapter,
  shouldAutoExpandDetail,
} from "@/adapt/session";
import { LookupBox } from "@/components/LookupBox";
import { PdfPageViewer } from "@/components/PdfPageViewer";
import { ProfilePanel } from "@/components/ProfilePanel";
import { TailoredBar } from "@/components/TailoredBar";
import { useT } from "@/i18n/context";
import { GENERATION_MODEL, TRANSLATION_MODEL } from "@/lib/config";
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
  onRerunWithModel?: () => void;
  onClearSession?: () => void;
  onOpenEvidence: (article: number, subArticle?: string, tab?: "text" | "official") => void;
  onAskAnother?: () => void;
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

function Accordion({
  id,
  title,
  defaultOpen = false,
  onToggleOpen,
  children,
}: {
  id: string;
  title: string;
  defaultOpen?: boolean;
  onToggleOpen?: (id: string, nextOpen: boolean) => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-[var(--border)] last:border-b-0">
      <button
        type="button"
        id={`${id}-btn`}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => {
          const next = !open;
          setOpen(next);
          onToggleOpen?.(id, next);
        }}
        className="flex min-h-[48px] w-full items-center justify-between gap-3 py-3 text-left text-sm font-semibold text-[var(--foreground)] hover:text-[var(--accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
      >
        <span>{title}</span>
        <span aria-hidden="true" className="text-base text-[var(--muted)]">
          {open ? "−" : "+"}
        </span>
      </button>
      {open && (
        <div id={`${id}-panel`} aria-labelledby={`${id}-btn`} className="pb-4 pt-1">
          {children}
        </div>
      )}
    </div>
  );
}

export function ResultView({
  result,
  role,
  switchingRole,
  amTranslation,
  translatingAnswer = false,
  onSwitchRole,
  onRerunWithModel,
  onClearSession,
  onOpenEvidence,
  onAskAnother,
}: ResultViewProps) {
  const { lang, t } = useT();
  const { session, trackAccordion, trackDetailExpand, undo } = useAdaptive();
  const [eventDate, setEventDate] = useState("");
  const [reportIssue, setReportIssue] = useState("Incorrect citation");
  const [copied, setCopied] = useState(false);
  const [showEnglishOriginal, setShowEnglishOriginal] = useState(false);
  const [noticeDetailsOpen, setNoticeDetailsOpen] = useState(false);
  const [relatedArticles, setRelatedArticles] = useState<RelatedArticleItem[]>([]);
  const [chapterSuggestions, setChapterSuggestions] = useState<RelatedArticleItem[]>([]);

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

  const bannerArticle = answer.key_points[0]?.article ?? 3;
  const bannerSub = answer.key_points[0]?.sub_article;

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

  const [selectedPointerArt, setActivePointerArt] = useState<number | null>(
    null
  );
  const activePointerArt =
    selectedPointerArt !== null && pointerArticles.includes(selectedPointerArt)
      ? selectedPointerArt
      : pointerArticles[0] ?? null;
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
      `Checked citations: ${verifier_report.passed_citations}/${verifier_report.total_citations} (removed: ${verifier_report.removed_count})`,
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
  const otherRoleLabel =
    otherRole === "employer"
      ? t("guide_role_employer")
      : t("guide_role_worker");

  const warningMessages: string[] = [];
  if (has_unreviewed_rules) warningMessages.push(t("warning_unreviewed_rules"));
  else if (has_auto_checked_only_rules)
    warningMessages.push(t("warning_auto_checked_rules"));
  if (has_partly_supported_rules)
    warningMessages.push(t("warning_partly_supported_rules"));
  if (lang === "am" && amTranslation)
    warningMessages.push(t("result_am_machine_warning"));

  const topSteps = answer.checklist.slice(0, 3);

  const citedNums = useMemo(
    () => answer.key_points.map((k) => k.article),
    [answer.key_points]
  );

  useEffect(() => {
    if (citedNums.length === 0) return;
    let cancelled = false;
    fetch(`/api/for-you?articles=${citedNums.join(",")}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && Array.isArray(d?.related)) {
          setRelatedArticles(d.related as RelatedArticleItem[]);
        }
      })
      .catch(() => {
        // ignore
      });
    return () => {
      cancelled = true;
    };
  }, [citedNums]);

  const repeatedChapter = getRepeatedChapter(session);
  useEffect(() => {
    if (!repeatedChapter) {
      return;
    }
    let cancelled = false;
    fetch(
      `/api/for-you?articles=${citedNums.join(",")}&chapter=${encodeURIComponent(
        repeatedChapter
      )}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && Array.isArray(d?.related)) {
          setChapterSuggestions((d.related as RelatedArticleItem[]).slice(0, 2));
        }
      })
      .catch(() => {
        // ignore
      });
    return () => {
      cancelled = true;
    };
  }, [repeatedChapter, citedNums]);

  const autoDetail = shouldAutoExpandDetail(session);
  const baseAccordionIds = [
    "acc-why",
    "acc-checklist",
    "acc-deadlines",
    "acc-who",
    "acc-checked",
    "acc-role",
    "acc-find-more",
    "acc-report",
  ];
  const { order: accordionOrder, reordered: accordionsReordered } =
    getAccordionOrder(baseAccordionIds, session);

  const handleAccordionToggle = (id: string, nextOpen: boolean) => {
    if (nextOpen) {
      trackAccordion(id);
      if (id === "acc-why" || id === "acc-checked") {
        trackDetailExpand();
      }
    }
  };

  return (
    <div className="space-y-5 pb-20 sm:pb-6 print:space-y-4">
      {/* a) Status Banner */}
      <section
        data-result-block="status-banner"
        className={`rounded-xl border p-4 sm:p-5 space-y-2 ${bannerStyles}`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BannerIcon applies={answer.applies} />
            <h2 className="text-lg font-bold">{bannerTitle}</h2>
          </div>
          <button
            type="button"
            onClick={() => onOpenEvidence(bannerArticle, bannerSub, "text")}
            className="no-print shrink-0 text-xs font-semibold underline hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-current rounded"
          >
            {t("result_see_article")}
          </button>
        </div>

        {!isApplicable && (
          <p lang={summaryField.fieldLang} className="text-sm leading-relaxed">
            {summaryField.text}
          </p>
        )}
      </section>

      {onRerunWithModel && onClearSession && (
        <>
          <TailoredBar onClear={onClearSession} />
          <ProfilePanel
          result={result}
          onRerunWithModel={onRerunWithModel}
          onClearSession={onClearSession}
        />
        </>
      )}

      {/* e) Non-applicable / unclear: only quoted provisions, labour office pointer, and PDF highlight */}
      {!isApplicable && (
        <div className="space-y-5">
          {answer.key_points.length > 0 && (
            <section
              data-result-block="quoted-provisions"
              className="rounded-xl bg-[var(--surface)] p-4 sm:p-5 space-y-3 border border-[var(--border)]"
            >
              <p className="text-xs text-[var(--muted)]">
                {t("law_text_english_note")}
              </p>
              {answer.key_points.map((kp, i) => (
                <div
                  key={i}
                  lang="en"
                  className="rounded-lg bg-[var(--surface-muted)]/60 p-3 text-sm space-y-1.5"
                >
                  <button
                    type="button"
                    onClick={() => onOpenEvidence(kp.article, kp.sub_article)}
                    className="inline-flex min-h-[32px] items-center rounded-md bg-[var(--accent)] px-2.5 py-1 font-mono text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
                  >
                    {formatChipLabel(kp.article, kp.sub_article)}
                  </button>
                  <p className="italic text-[var(--foreground)]">
                    &ldquo;{kp.quote}&rdquo;
                  </p>
                </div>
              ))}
            </section>
          )}

          <p
            data-result-block="labour-office-pointer"
            className="text-sm text-[var(--muted)]"
          >
            {t("result_labour_office_pointer")}
          </p>

          {pointerArticles.length > 0 && (
            <section
              data-result-block="beyond-pointers"
              className="no-print rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-4"
            >
              <div>
                <h3 className="text-base font-semibold">{t("beyond_title")}</h3>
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
                    className={`min-h-[36px] rounded-md border px-3 py-1 font-mono text-xs font-semibold transition-colors ${activePointerArt === artNum
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--foreground)]"
                      }`}
                  >
                    Art. {artNum}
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
        </div>
      )}

      {/* b) "Your answer" card (short summary + top 3 steps) */}
      {isApplicable && (
        <>
          <section
            data-result-block="your-answer"
            className="print-break-inside-avoid rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[var(--foreground)]">
                  {t("result_your_answer")}
                </h3>
                {lang === "am" && amTranslation && (
                  <button
                    type="button"
                    onClick={() => setShowEnglishOriginal((v) => !v)}
                    className="no-print min-h-[32px] rounded-md border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[var(--accent)] hover:bg-[var(--surface-muted)]"
                  >
                    {showEnglishOriginal
                      ? t("result_show_amharic_btn")
                      : t("result_show_english_btn")}
                  </button>
                )}
              </div>
              {lang === "am" && translatingAnswer && (
                <p className="text-xs text-[var(--muted)]">
                  {t("result_translating_answer")}
                </p>
              )}
              <p
                lang={summaryField.fieldLang}
                className="text-base leading-relaxed text-[var(--foreground)]"
              >
                {summaryField.text}
              </p>
              {summaryField.isFallback && (
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  {t("result_field_fallback_notice")}
                </p>
              )}
            </div>

            {topSteps.length > 0 && (
              <div className="border-t border-[var(--border)] pt-3 space-y-2">
                <h4 className="text-sm font-semibold text-[var(--foreground)]">
                  {t("result_what_to_do_next")}
                </h4>
                <ol className="list-decimal pl-5 space-y-1.5 text-sm text-[var(--foreground)]">
                  {topSteps.map((chk, idx) => {
                    const chkField = getFieldText(
                      `chk_${idx}`,
                      chk.item,
                      amTranslation?.translated.checklist_items[idx]
                    );
                    return (
                      <li key={idx}>
                        <span lang={chkField.fieldLang}>{chkField.text}</span>
                        {chk.article && (
                          <button
                            type="button"
                            lang="en"
                            onClick={() => onOpenEvidence(chk.article!)}
                            className="ml-1.5 font-mono text-xs font-semibold text-[var(--accent)] hover:underline"
                          >
                            [Art. {chk.article}]
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </section>

          {/* d) Consolidated single compact notice below the answer card */}
          {warningMessages.length > 0 && (
            <div
              data-result-block="consolidated-notice"
              className="no-print rounded-lg bg-[var(--surface-muted)] px-3.5 py-2.5 text-xs text-[var(--muted)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span>{t("result_combined_notice")}</span>
                <button
                  type="button"
                  aria-expanded={noticeDetailsOpen}
                  onClick={() => setNoticeDetailsOpen((v) => !v)}
                  className="font-semibold text-[var(--accent)] underline"
                >
                  {t("result_notice_details")}
                </button>
              </div>
              {noticeDetailsOpen && (
                <ul className="mt-2 list-disc pl-4 space-y-1 text-[var(--foreground)]">
                  {warningMessages.map((msg, i) => (
                    <li key={i}>{msg}</li>
                  ))}
                  <li>{t("law_text_english_note")}</li>
                </ul>
              )}
            </div>
          )}

          {/* Implicit session adaptation notices (with Undo) */}
          {repeatedChapter && chapterSuggestions.length > 0 && (
            <div
              id="adapt-chapter-suggestion"
              className="no-print flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--accent)]/30 bg-[var(--accent)]/8 px-3.5 py-2 text-xs"
            >
              <div>
                <span className="font-semibold">
                  {t("adapt_chapter_suggestion", {
                    chapter: repeatedChapter,
                    count: session.openedArticles.filter(
                      (a) => a.chapter === repeatedChapter
                    ).length,
                  })}
                </span>{" "}
                {chapterSuggestions.map((item) => (
                  <button
                    key={item.article_number}
                    type="button"
                    lang="en"
                    onClick={() => onOpenEvidence(item.article_number)}
                    className="ml-1.5 font-mono font-semibold text-[var(--accent)] underline"
                  >
                    Art. {item.article_number}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => undo("chapter_suggestion")}
                className="font-semibold text-[var(--muted)] underline"
              >
                {t("adapt_undo")}
              </button>
            </div>
          )}

          {accordionsReordered && (
            <div className="no-print flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
              <span>{t("adapt_reordered_notice")}</span>
              <button
                type="button"
                onClick={() => undo("reorder_accordions")}
                className="font-semibold text-[var(--accent)] underline"
              >
                {t("adapt_undo")}
              </button>
            </div>
          )}

          {autoDetail && (
            <div className="no-print flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
              <span>{t("adapt_detail_inferred_notice")}</span>
              <button
                type="button"
                onClick={() => undo("detail_level")}
                className="font-semibold text-[var(--accent)] underline"
              >
                {t("adapt_undo")}
              </button>
            </div>
          )}

          {/* c) Collapsed accordions (reordered by usage when applicable) */}
          <div
            data-result-block="accordions"
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 sm:px-5"
          >
            {accordionOrder.map((accId) => {
              if (accId === "acc-why") {
                return (
                  <Accordion
                    key={accId}
                    id="acc-why"
                    defaultOpen={autoDetail}
                    onToggleOpen={handleAccordionToggle}
                    title={t("result_why_accordion", {
                      count: answer.key_points.length,
                    })}
                  >
                    <p className="mb-3 text-xs text-[var(--muted)]">
                      {t("law_text_english_note")}
                    </p>
                    <ul className="space-y-3">
                      {answer.key_points.map((kp, i) => {
                        const claimField = getFieldText(
                          `kp_${i}`,
                          kp.claim,
                          amTranslation?.translated.key_points_claims[i]
                        );
                        return (
                          <li key={i} className="space-y-1.5 border-b border-[var(--border)]/60 pb-3 last:border-b-0 last:pb-0">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <p
                                lang={claimField.fieldLang}
                                className="text-sm font-medium text-[var(--foreground)]"
                              >
                                {claimField.text}
                              </p>
                              <button
                                type="button"
                                lang="en"
                                onClick={() =>
                                  onOpenEvidence(kp.article, kp.sub_article)
                                }
                                className="shrink-0 rounded-md bg-[var(--accent)]/12 px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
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
                  </Accordion>
                );
              }
              if (accId === "acc-checklist") {
                return (
                  <Accordion
                    key={accId}
                    id="acc-checklist"
                    onToggleOpen={handleAccordionToggle}
                    title={t("result_checklist_accordion", {
                      count: answer.checklist.length,
                    })}
                  >
                    <ul className="space-y-2 text-sm">
                      {answer.checklist.map((chk, idx) => {
                        const chkField = getFieldText(
                          `chk_${idx}`,
                          chk.item,
                          amTranslation?.translated.checklist_items[idx]
                        );
                        return (
                          <li
                            key={idx}
                            className="rounded-lg bg-[var(--surface-muted)]/60 p-3 text-sm"
                          >
                            <span lang={chkField.fieldLang}>{chkField.text}</span>
                            {chk.article ? (
                              <button
                                type="button"
                                lang="en"
                                onClick={() => onOpenEvidence(chk.article!)}
                                className="ml-1.5 font-mono text-xs font-semibold text-[var(--accent)] hover:underline"
                              >
                                [Art. {chk.article}]
                              </button>
                            ) : (
                              <span className="mt-1 block text-xs text-amber-700 dark:text-amber-300">
                                {t("result_general_practice_badge")}
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </Accordion>
                );
              }
              if (accId === "acc-deadlines") {
                return (
                  <Accordion
                    key={accId}
                    id="acc-deadlines"
                    onToggleOpen={handleAccordionToggle}
                    title={t("result_deadlines_accordion", {
                      count: answer.deadlines.length,
                    })}
                  >
                    <div className="space-y-4">
                      <ul className="space-y-2 text-sm">
                        {answer.deadlines.map((d, idx) => {
                          const dlField = getFieldText(
                            `dl_${idx}`,
                            d.text,
                            amTranslation?.translated.deadlines_texts[idx]
                          );
                          return (
                            <li key={idx} className="rounded-lg bg-[var(--surface-muted)]/60 p-3">
                              <span lang={dlField.fieldLang}>{dlField.text}</span>{" "}
                              <button
                                type="button"
                                lang="en"
                                onClick={() => onOpenEvidence(d.article)}
                                className="font-mono text-xs font-semibold text-[var(--accent)] hover:underline"
                              >
                                [Art. {d.article}]
                              </button>
                            </li>
                          );
                        })}
                      </ul>

                      <div className="border-t border-[var(--border)] pt-3 space-y-2">
                        <label
                          htmlFor="deadline-event-date"
                          className="block text-xs font-semibold text-[var(--foreground)]"
                        >
                          {t("result_deadline_helper_heading")}
                        </label>
                        <p className="text-xs text-[var(--muted)]">
                          {t("result_deadline_helper_desc")}
                        </p>
                        <input
                          id="deadline-event-date"
                          type="date"
                          value={eventDate}
                          onChange={(e) => setEventDate(e.target.value)}
                          className="min-h-[40px] rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-sm"
                        />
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
                                    <span>
                                      <strong>{r.outcome}</strong> —{" "}
                                      {r.article_refs.join(", ")}
                                      {computed && (
                                        <span className="ml-2 font-mono text-[var(--accent)]">
                                          ({computed.formula} → {computed.dateStr})
                                        </span>
                                      )}
                                    </span>
                                    <span className="text-amber-700 dark:text-amber-300">
                                      {computed ? "Checked" : `See ${r.article_refs[0]}`}
                                    </span>
                                  </div>
                                );
                              })}
                          </div>
                        )}
                      </div>
                    </div>
                  </Accordion>
                );
              }
              if (accId === "acc-who") {
                return (
                  <Accordion
                    key={accId}
                    id="acc-who"
                    onToggleOpen={handleAccordionToggle}
                    title={t("result_who_accordion", {
                      count: answer.who_to_approach.length,
                    })}
                  >
                    <ul className="space-y-2 text-sm">
                      {answer.who_to_approach.map((w, idx) => {
                        const whoField = getFieldText(
                          `who_${idx}`,
                          w,
                          amTranslation?.translated.who_to_approach[idx]
                        );
                        return (
                          <li
                            key={idx}
                            lang={whoField.fieldLang}
                            className="rounded-lg bg-[var(--surface-muted)]/60 p-3"
                          >
                            {whoField.text}
                          </li>
                        );
                      })}
                    </ul>
                  </Accordion>
                );
              }
              if (accId === "acc-checked") {
                return (
                  <Accordion
                    key={accId}
                    id="acc-checked"
                    onToggleOpen={handleAccordionToggle}
                    title={t("result_checked_accordion")}
                  >
                    <div className="space-y-2 text-xs text-[var(--muted)]">
                      <p className="font-medium text-[var(--foreground)]">
                        {t("result_checked_summary", {
                          passed: verifier_report.passed_citations,
                          removed: verifier_report.removed_count,
                          nonLegal: verifier_report.non_legal_items,
                        })}
                      </p>
                      {warningMessages.map((msg, i) => (
                        <p key={i}>{msg}</p>
                      ))}
                      <p lang="en">
                        {t("result_model_info", {
                          model:
                            lang === "am"
                              ? `${GENERATION_MODEL} + ${TRANSLATION_MODEL}`
                              : GENERATION_MODEL,
                        })}
                      </p>
                    </div>
                  </Accordion>
                );
              }
              if (accId === "acc-role") {
                return (
                  <Accordion
                    key={accId}
                    id="acc-role"
                    onToggleOpen={handleAccordionToggle}
                    title={t("result_role_accordion", { role: otherRoleLabel })}
                  >
                    <button
                      type="button"
                      disabled={switchingRole}
                      onClick={() => onSwitchRole(otherRole)}
                      className="min-h-[44px] rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2 text-sm font-semibold text-[var(--foreground)] hover:border-[var(--accent)] disabled:opacity-50"
                    >
                      {switchingRole
                        ? t("result_switching_role", { role: otherRole })
                        : otherRole === "employer"
                          ? t("result_switch_to_employer")
                          : t("result_switch_to_worker")}
                    </button>
                  </Accordion>
                );
              }
              if (accId === "acc-find-more") {
                return (
                  <Accordion
                    key={accId}
                    id="acc-find-more"
                    onToggleOpen={handleAccordionToggle}
                    title={t("result_find_more_accordion")}
                  >
                    <div className="space-y-4">
                      {relatedArticles.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="text-xs font-semibold text-[var(--foreground)]">
                            {t("adapt_related_articles")}
                          </h4>
                          <ul lang="en" className="space-y-1.5">
                            {relatedArticles.map((rel) => (
                              <li key={rel.article_number}>
                                <button
                                  type="button"
                                  onClick={() => onOpenEvidence(rel.article_number)}
                                  className="w-full rounded-lg bg-[var(--surface-muted)]/60 px-3 py-2 text-left text-xs hover:bg-[var(--accent)]/10"
                                >
                                  <span className="font-mono font-semibold text-[var(--accent)]">
                                    Art. {rel.article_number}: {rel.title}
                                  </span>{" "}
                                  <span className="text-[var(--muted)]">
                                    ({rel.reason})
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <LookupBox
                        onSelectArticle={(art) =>
                          onOpenEvidence(art, undefined, "official")
                        }
                      />
                      {showBeyondPointers && pointerArticles.length > 0 && (
                        <div className="space-y-3">
                          <p className="text-xs font-semibold">{t("beyond_title")}</p>
                          <div className="flex flex-wrap gap-2">
                            {pointerArticles.map((artNum) => (
                              <button
                                key={artNum}
                                type="button"
                                lang="en"
                                onClick={() => setActivePointerArt(artNum)}
                                className={`min-h-[34px] rounded-md border px-3 py-1 font-mono text-xs font-semibold ${activePointerArt === artNum
                                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                                  : "border-[var(--border)] bg-[var(--surface-muted)]"
                                  }`}
                              >
                                Art. {artNum}
                              </button>
                            ))}
                          </div>
                          {activePointerArt !== null &&
                            pointerLocations[activePointerArt] && (
                              <PdfPageViewer
                                articleNumber={activePointerArt}
                                regions={pointerLocations[activePointerArt].regions}
                                pages={pointerLocations[activePointerArt].pages}
                                totalPages={
                                  pointerLocations[activePointerArt].totalPages
                                }
                              />
                            )}
                        </div>
                      )}
                    </div>
                  </Accordion>
                );
              }
              return (
                <Accordion
                  key={accId}
                  id="acc-report"
                  onToggleOpen={handleAccordionToggle}
                  title={t("result_report_accordion")}
                >
                  <div className="space-y-3 text-xs">
                    <p className="text-[var(--muted)]">{t("result_report_title")}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={t("result_report_issue_label")}
                        value={reportIssue}
                        onChange={(e) => setReportIssue(e.target.value)}
                        className="min-h-[40px] rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs"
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
                        <option value="Other">
                          {t("result_report_issue_other")}
                        </option>
                      </select>
                      <button
                        type="button"
                        onClick={copyProblemReport}
                        className="min-h-[40px] rounded-lg bg-[var(--accent)] px-3.5 py-1.5 font-semibold text-white hover:bg-[var(--accent-hover)]"
                      >
                        {copied ? t("result_report_copied") : t("result_report_copy")}
                      </button>
                    </div>
                  </div>
                </Accordion>
              );
            })}
          </div>

          {/* Desktop Print / Ask Another buttons */}
          <div className="no-print hidden sm:flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[44px] rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              {t("result_save_print")}
            </button>
            {onAskAnother && (
              <button
                type="button"
                onClick={onAskAnother}
                className="min-h-[44px] rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
              >
                {t("result_ask_another")}
              </button>
            )}
          </div>
        </>
      )}

      {/* f) Sticky bottom bar on mobile */}
      <div className="no-print fixed inset-x-0 bottom-0 z-20 flex items-center gap-2 border-t border-[var(--border)] bg-[var(--surface)]/95 px-4 py-2.5 backdrop-blur sm:hidden">
        {isApplicable && (
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] flex-1 rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white"
          >
            {t("result_save_print")}
          </button>
        )}
        {onAskAnother && (
          <button
            type="button"
            onClick={onAskAnother}
            className="min-h-[44px] flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--foreground)]"
          >
            {t("result_ask_another")}
          </button>
        )}
      </div>
    </div>
  );
}
