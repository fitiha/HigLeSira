"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAdaptive } from "@/adapt/AdaptiveContext";
import {
  hasActiveProfile,
  toUserProfile,
} from "@/adapt/userModel";
import { TailoredBar } from "@/components/TailoredBar";
import { useT } from "@/i18n/context";

interface RecommendedItem {
  article_number: number;
  title: string;
  chapter_display: string | null;
  tier: "recommended" | "maybe" | "not_relevant";
  reason: string;
}

export default function HomePage() {
  const { t } = useT();
  const { userModel, updateExplicit, session, trackArticle } = useAdaptive();
  const active = hasActiveProfile(userModel);
  const [recommended, setRecommended] = useState<RecommendedItem[]>([]);

  useEffect(() => {
    if (!active) return;
    let mounted = true;
    fetch("/api/for-you", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile: toUserProfile(userModel) }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (mounted && Array.isArray(d?.articles)) {
          setRecommended(
            (d.articles as RecommendedItem[])
              .filter((a) => a.tier === "recommended")
              .slice(0, 4)
          );
        }
      })
      .catch(() => {
        // non-blocking
      });
    return () => {
      mounted = false;
    };
  }, [active, userModel]);

  const recentArticles = useMemo(() => {
    const seen = new Set<number>();
    const list: number[] = [];
    for (let i = session.openedArticles.length - 1; i >= 0; i--) {
      const num = session.openedArticles[i].article;
      if (!seen.has(num)) {
        seen.add(num);
        list.push(num);
      }
      if (list.length >= 6) break;
    }
    return list;
  }, [session.openedArticles]);

  const applyPersona = (kind: "worker" | "employer" | "domestic") => {
    if (kind === "worker") {
      updateExplicit("role", "worker");
      updateExplicit("work_type", "regular_employee");
      updateExplicit("situations", ["dismissed"]);
    } else if (kind === "employer") {
      updateExplicit("role", "employer");
      updateExplicit("work_type", "regular_employee");
      updateExplicit("situations", ["dismissed"]);
    } else {
      updateExplicit("role", "worker");
      updateExplicit("work_type", "household_or_private_service");
      updateExplicit("situations", ["other"]);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-16 space-y-10">
      {active || recentArticles.length > 0 ? (
        <section
          data-personalized-workspace="true"
          className="space-y-6"
        >
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              {t("home_eyebrow")}
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
              {t("home_workspace_heading")}
            </h1>
          </div>

          <TailoredBar onClear={() => setRecommended([])} />

          <div className="flex flex-wrap gap-3">
            <Link
              href="/guide"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              {t("home_workspace_continue_guide")}
            </Link>
            <Link
              href="/law"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-sm font-semibold text-[var(--foreground)] hover:border-[var(--accent)]"
            >
              {t("home_workspace_open_law")}
            </Link>
          </div>

          {recommended.length > 0 && (
            <div className="space-y-3 border-t border-[var(--border)] pt-6">
              <h2 className="text-sm font-bold text-[var(--foreground)]">
                {t("home_workspace_recommended")}
              </h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {recommended.map((art) => (
                  <Link
                    key={art.article_number}
                    href={`/law/${art.article_number}`}
                    onClick={() =>
                      trackArticle(art.article_number, art.chapter_display)
                    }
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 transition-colors hover:border-[var(--accent)]"
                  >
                    <span
                      lang="en"
                      className="font-mono text-xs font-semibold text-[var(--accent)]"
                    >
                      Article {art.article_number}
                    </span>
                    <div
                      lang="en"
                      className="mt-1 text-sm font-semibold text-[var(--foreground)]"
                    >
                      {art.title}
                    </div>
                    <div className="mt-1 text-[11px] text-[var(--muted)]">
                      {art.reason}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {recentArticles.length > 0 && (
            <div className="space-y-2.5 border-t border-[var(--border)] pt-6">
              <h2 className="text-sm font-bold text-[var(--foreground)]">
                {t("home_workspace_recent")}
              </h2>
              <div className="flex flex-wrap gap-2">
                {recentArticles.map((num) => (
                  <Link
                    key={num}
                    href={`/law/${num}`}
                    lang="en"
                    className="inline-flex min-h-[34px] items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-xs font-semibold text-[var(--accent)] hover:border-[var(--accent)]"
                  >
                    Art. {num}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      ) : (
        <>
          <section className="space-y-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              {t("home_eyebrow")}
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
              {t("home_title")}
            </h1>
            <p className="text-base text-[var(--muted)] sm:text-lg">
              {t("home_subtitle")}
            </p>

            <div className="pt-2">
              <Link
                href="/guide"
                className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[var(--accent)] px-7 py-3 text-base font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
              >
                {t("home_cta_start")}
              </Link>
            </div>
          </section>

          <section className="space-y-3 border-t border-[var(--border)] pt-7">
            <h2 className="text-sm font-bold text-[var(--foreground)]">
              {t("home_personas_heading")}
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => applyPersona("worker")}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors hover:border-[var(--accent)]"
              >
                <div className="text-sm font-bold text-[var(--foreground)]">
                  {t("home_persona_worker")}
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {t("home_persona_worker_desc")}
                </p>
              </button>
              <button
                type="button"
                onClick={() => applyPersona("employer")}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors hover:border-[var(--accent)]"
              >
                <div className="text-sm font-bold text-[var(--foreground)]">
                  {t("home_persona_employer")}
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {t("home_persona_employer_desc")}
                </p>
              </button>
              <button
                type="button"
                onClick={() => applyPersona("domestic")}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors hover:border-[var(--accent)]"
              >
                <div className="text-sm font-bold text-[var(--foreground)]">
                  {t("home_persona_domestic")}
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {t("home_persona_domestic_desc")}
                </p>
              </button>
            </div>
          </section>

          <ul className="space-y-3 border-t border-[var(--border)] pt-8 text-base text-[var(--foreground)]">
            <li className="flex items-start gap-3">
              <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />
              <span>{t("home_promise_1")}</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />
              <span>{t("home_promise_2")}</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />
              <span>{t("home_promise_3")}</span>
            </li>
          </ul>
        </>
      )}

      <p className="text-sm text-[var(--muted)]">
        {t("home_disclaimer_short")}{" "}
        <Link
          href="/about"
          className="font-semibold text-[var(--accent)] underline hover:text-[var(--accent-hover)]"
        >
          {t("home_read_more")}
        </Link>
      </p>
    </div>
  );
}
