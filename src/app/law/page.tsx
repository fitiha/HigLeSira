"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { EvidenceDrawer } from "@/components/EvidenceDrawer";
import { LookupBox } from "@/components/LookupBox";
import { TailoredBar } from "@/components/TailoredBar";
import { useT } from "@/i18n/context";
import { useAdaptive } from "@/adapt/AdaptiveContext";
import { hasActiveProfile, toUserProfile } from "@/adapt/userModel";

interface ForYouArticleItem {
  article_number: number;
  title: string;
  part: string | null;
  chapter: string | null;
  chapter_display: string | null;
  tier: "recommended" | "maybe" | "not_relevant";
  reason: string;
}

interface ForYouResponse {
  gate_result: "applies" | "does_not_apply" | "unclear";
  recommended_chapters: string[];
  articles: ForYouArticleItem[];
}

interface SearchArticleItem {
  article_number: number;
  title: string;
  part: string | null;
  chapter: string | null;
  chapter_display: string | null;
  score?: number;
  bm25_rank?: number;
  vector_rank?: number;
  snippet?: string;
}

interface ArticleDetail {
  article_number: number;
  title: string;
  part: string | null;
  chapter_display: string | null;
  text: string;
  sub_articles: { number: string; text: string }[];
}

export default function LawExplorerPage() {
  const { t } = useT();
  const { userModel, session, trackArticle, clearAllSession } = useAdaptive();
  const [tab, setTab] = useState<"all" | "for_you">("all");
  const [tabAutoSet, setTabAutoSet] = useState(false);

  useEffect(() => {
    if (tabAutoSet) return;
    if (hasActiveProfile(userModel)) {
      const raf = requestAnimationFrame(() => {
        setTab("for_you");
        setTabAutoSet(true);
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [userModel, tabAutoSet]);
  const [showAllForYou, setShowAllForYou] = useState(false);
  const [forYouData, setForYouData] = useState<ForYouResponse | null>(null);
  const [forYouLoading, setForYouLoading] = useState(false);

  const [allArticles, setAllArticles] = useState<SearchArticleItem[]>([]);
  const [results, setResults] = useState<SearchArticleItem[]>([]);
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"hybrid" | "keyword" | "vector">("hybrid");
  const [partFilter, setPartFilter] = useState("");
  const [chapterFilter, setChapterFilter] = useState("");
  const [selectedNum, setSelectedNum] = useState<number | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<ArticleDetail | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pdfModalArticle, setPdfModalArticle] = useState<number | null>(null);

  const openedSet = useMemo(
    () => new Set(session.openedArticles.map((o) => o.article)),
    [session.openedArticles]
  );

  useEffect(() => {
    if (tab !== "for_you") return;
    let active = true;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (active) setForYouLoading(true);
    });
    fetch("/api/for-you", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile: toUserProfile(userModel) }),
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((d: ForYouResponse) => {
        if (!active) return;
        setForYouData(d);
        if (d.articles && d.articles.length > 0 && selectedNum === null) {
          setSelectedNum(d.articles[0].article_number);
        }
      })
      .catch((err) => {
        if (active && err.name !== "AbortError") {
          setError("Could not load personalized recommendations.");
        }
      })
      .finally(() => {
        if (active) setForYouLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [tab, userModel, selectedNum]);

  useEffect(() => {
    fetch("/api/search")
      .then((r) => r.json())
      .then((d) => {
        const list = (d.results ?? []) as SearchArticleItem[];
        setAllArticles(list);
        setResults(list);
        if (list.length > 0) setSelectedNum(list[0].article_number);
      })
      .catch(() => setError("Could not load articles."));
  }, []);

  useEffect(() => {
    if (selectedNum === null) return;
    fetch(`/api/article/${selectedNum}`)
      .then((r) => r.json())
      .then((d) => setSelectedArticle(d as ArticleDetail))
      .catch(() => setSelectedArticle(null));
  }, [selectedNum]);

  const parts = useMemo(
    () => Array.from(new Set(allArticles.map((a) => a.part).filter(Boolean))) as string[],
    [allArticles]
  );

  const chapters = useMemo(() => {
    const filtered = partFilter
      ? allArticles.filter((a) => a.part === partFilter)
      : allArticles;
    const seen = new Map<string, string>();
    for (const a of filtered) {
      if (a.chapter) seen.set(a.chapter, a.chapter_display ?? a.chapter);
    }
    return Array.from(seen.entries());
  }, [allArticles, partFilter]);

  const runSearch = async (
    nextQ = query,
    nextMode = mode,
    nextPart = partFilter,
    nextChapter = chapterFilter
  ) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (nextQ.trim()) params.set("q", nextQ.trim());
      params.set("mode", nextMode);
      if (nextPart) params.set("part", nextPart);
      if (nextChapter) params.set("chapter", nextChapter);

      const res = await fetch(`/api/search?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Search failed.");
      const list = (data.results ?? []) as SearchArticleItem[];
      setResults(list);
      if (list.length > 0) setSelectedNum(list[0].article_number);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
          {t("law_eyebrow")}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          {t("law_title")}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {t("law_subtitle")}
        </p>
        <p className="mt-2 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/60 px-3 py-2 text-xs text-[var(--muted)]">
          {t("law_text_english_note")}
        </p>
      </div>

      {/* Search Box First + Collapsed Browse Tree */}
      <LookupBox
        onSelectArticle={(artNum) => {
          setSelectedNum(artNum);
          setPdfModalArticle(artNum);
          const match = allArticles.find((a) => a.article_number === artNum);
          trackArticle(artNum, match?.chapter ?? null);
        }}
      />

      <TailoredBar />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1">
          <button
            id="law-tab-all"
            type="button"
            onClick={() => setTab("all")}
            className={`min-h-[38px] rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${
              tab === "all"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {t("law_tab_all")}
          </button>
          <button
            id="law-tab-for-you"
            type="button"
            onClick={() => setTab("for_you")}
            className={`min-h-[38px] rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${
              tab === "for_you"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {t("law_tab_for_you")}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {tab === "for_you" && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--foreground)]">
              <input
                id="law-show-all-toggle"
                type="checkbox"
                checked={showAllForYou}
                onChange={(e) => setShowAllForYou(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border)] accent-[var(--accent)]"
              />
              {t("law_show_all_toggle")}
            </label>
          )}
          {session.openedArticles.length > 0 && (
            <button
              type="button"
              onClick={clearAllSession}
              className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--muted)] hover:bg-[var(--surface-muted)]"
            >
              {t("adapt_clear_session")}
            </button>
          )}
        </div>
      </div>

      {tab === "for_you" && (
        <p className="text-xs text-[var(--muted)]">
          {t("law_for_you_hint")}
        </p>
      )}

      <details className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <summary className="cursor-pointer text-sm font-semibold text-[var(--foreground)] select-none">
          {t("law_browse_tree")}
        </summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch();
          }}
          className="mt-3 space-y-3 border-t border-[var(--border)] pt-3"
        >
          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("law_search_placeholder")}
              className="min-h-[42px] min-w-[200px] flex-1 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="min-h-[42px] rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              {loading ? t("law_searching") : t("law_search_btn")}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="inline-flex rounded-lg border border-[var(--border)] p-0.5">
              {(
                [
                  ["hybrid", t("law_mode_hybrid")],
                  ["keyword", t("law_mode_bm25")],
                  ["vector", t("law_mode_vector")],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMode(m);
                    if (query.trim()) runSearch(query, m, partFilter, chapterFilter);
                  }}
                  className={`min-h-[32px] rounded-md px-2.5 py-1 font-medium ${
                    mode === m
                      ? "bg-[var(--accent)] text-white"
                      : "text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <select
              aria-label={t("law_all_parts")}
              value={partFilter}
              onChange={(e) => {
                const p = e.target.value;
                setPartFilter(p);
                setChapterFilter("");
                runSearch(query, mode, p, "");
              }}
              className="min-h-[36px] max-w-xs rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs"
            >
              <option value="">{t("law_all_parts")}</option>
              {parts.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              aria-label={t("law_all_chapters")}
              value={chapterFilter}
              onChange={(e) => {
                const c = e.target.value;
                setChapterFilter(c);
                runSearch(query, mode, partFilter, c);
              }}
              className="min-h-[36px] max-w-xs rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs"
            >
              <option value="">{t("law_all_chapters")}</option>
              {chapters.map(([raw, disp]) => (
                <option key={raw} value={raw}>
                  {disp}
                </option>
              ))}
            </select>
          </div>
        </form>
      </details>

      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Split List + Article Reader */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-2 max-h-[65vh] overflow-y-auto pr-1">
          {tab === "all" ? (
            <>
              <p className="text-xs font-medium text-[var(--muted)]">
                {t("law_results_heading", { count: results.length })}
              </p>
              {results.map((item) => {
                const active = selectedNum === item.article_number;
                const isOpened = openedSet.has(item.article_number);
                return (
                  <button
                    key={item.article_number}
                    type="button"
                    lang="en"
                    onClick={() => {
                      setSelectedNum(item.article_number);
                      trackArticle(item.article_number, item.chapter);
                    }}
                    className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent)]/10"
                        : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                        Article {item.article_number}
                      </span>
                      <div className="flex items-center gap-2">
                        {isOpened && (
                          <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted)]">
                            {t("law_opened_badge")}
                          </span>
                        )}
                        {item.score !== undefined && (
                          <span className="font-mono text-[11px] text-[var(--muted)]">
                            score {item.score.toFixed(3)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[var(--foreground)]">
                      {item.title}
                    </div>
                    {item.chapter_display && (
                      <div className="mt-1 text-[11px] text-[var(--muted)]">
                        {item.chapter_display}
                      </div>
                    )}
                  </button>
                );
              })}
            </>
          ) : forYouLoading && !forYouData ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs text-[var(--muted)]">
              {t("law_searching")}
            </div>
          ) : (
            (() => {
              const visibleItems = (forYouData?.articles ?? []).filter(
                (item) => showAllForYou || item.tier !== "not_relevant"
              );
              return (
                <>
                  <p className="text-xs font-medium text-[var(--muted)]">
                    {t("law_results_heading", { count: visibleItems.length })}
                  </p>
                  {visibleItems.map((item) => {
                    const active = selectedNum === item.article_number;
                    const isOpened = openedSet.has(item.article_number);
                    const tierBadge =
                      item.tier === "recommended"
                        ? {
                            label: t("law_tier_recommended"),
                            cls: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200",
                          }
                        : item.tier === "maybe"
                          ? {
                              label: t("law_tier_maybe"),
                              cls: "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200",
                            }
                          : {
                              label: t("law_tier_not_relevant"),
                              cls: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
                            };
                    return (
                      <button
                        key={item.article_number}
                        type="button"
                        onClick={() => {
                          setSelectedNum(item.article_number);
                          trackArticle(item.article_number, item.chapter);
                        }}
                        className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent)]/10"
                            : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span lang="en" className="font-mono text-xs font-semibold text-[var(--accent)]">
                            Article {item.article_number}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {isOpened && (
                              <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted)]">
                                {t("law_opened_badge")}
                              </span>
                            )}
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${tierBadge.cls}`}
                            >
                              {tierBadge.label}
                            </span>
                          </div>
                        </div>
                        <div lang="en" className="mt-1 text-sm font-semibold text-[var(--foreground)]">
                          {item.title}
                        </div>
                        <div className="mt-1 text-[11px] text-[var(--muted)]">
                          {item.reason}
                        </div>
                      </button>
                    );
                  })}
                </>
              );
            })()
          )}
        </div>

        <div className="lg:col-span-7">
          {selectedArticle ? (
            <article
              lang="en"
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
                <div>
                  <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                    Article {selectedArticle.article_number}
                  </span>
                  <h2 className="mt-1 text-xl font-bold">
                    {selectedArticle.title}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {[selectedArticle.part, selectedArticle.chapter_display]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <Link
                  href={`/law/${selectedArticle.article_number}`}
                  className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--surface-muted)]"
                >
                  Permalink →
                </Link>
              </div>

              {selectedArticle.sub_articles.length > 0 ? (
                <div className="space-y-3">
                  {selectedArticle.sub_articles.map((sub) => (
                    <div
                      key={sub.number}
                      className="rounded-lg bg-[var(--surface-muted)]/60 p-3 text-sm leading-relaxed whitespace-pre-wrap"
                    >
                      <span className="font-semibold text-[var(--accent)]">
                        {sub.number}/{" "}
                      </span>
                      {sub.text}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="whitespace-pre-wrap text-sm leading-relaxed">
                  {selectedArticle.text}
                </div>
              )}
            </article>
          ) : (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-sm text-[var(--muted)]">
              Select an article to read its full text.
            </div>
          )}
        </div>
      </div>

      <EvidenceDrawer
        articleNumber={pdfModalArticle}
        initialTab="official"
        onClose={() => setPdfModalArticle(null)}
      />
    </div>
  );
}
