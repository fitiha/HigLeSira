"use client";

import { useState } from "react";
import { useT } from "@/i18n/context";

interface LookupItem {
  article_number: number;
  title: string;
  chapter_display: string | null;
  snippet: string;
  pages: number[];
}

export function LookupBox({
  onSelectArticle,
}: {
  onSelectArticle: (articleNumber: number) => void;
}) {
  const { t } = useT();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<LookupItem[] | null>(null);

  const runLookup = async () => {
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/lookup?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t("guide_err_generic"));
      setResults((data.results ?? []) as LookupItem[]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t("guide_err_generic"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="no-print rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
      <h3 className="text-base font-semibold">{t("lookup_title")}</h3>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runLookup();
        }}
        className="flex flex-wrap gap-2"
      >
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("lookup_placeholder")}
          className="min-h-[40px] min-w-[200px] flex-1 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        />
        <button
          type="submit"
          disabled={loading}
          className="min-h-[40px] rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          {loading ? t("lookup_loading") : t("lookup_btn")}
        </button>
      </form>

      {error && (
        <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
      )}

      {results !== null && results.length === 0 && (
        <p className="text-xs text-[var(--muted)]">{t("lookup_empty")}</p>
      )}

      {results && results.length > 0 && (
        <ul lang="en" className="space-y-2 pt-1">
          {results.map((item) => (
            <li key={item.article_number}>
              <button
                type="button"
                onClick={() => onSelectArticle(item.article_number)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/50 p-3 text-left transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)]/8"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                    Art. {item.article_number}: {item.title}
                  </span>
                  {item.pages.length > 0 && (
                    <span className="font-mono text-[11px] text-[var(--muted)]">
                      p. {item.pages.join(", ")}
                    </span>
                  )}
                </div>
                {item.chapter_display && (
                  <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                    {item.chapter_display}
                  </p>
                )}
                <p className="mt-1 text-xs text-[var(--muted)] line-clamp-2">
                  {item.snippet}…
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
