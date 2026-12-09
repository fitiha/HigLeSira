"use client";

import Link from "next/link";
import { useT } from "@/i18n/context";

export default function HomePage() {
  const { t } = useT();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
        <svg
          className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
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
        <p>
          <span className="font-semibold">{t("home_banner_lead")}</span>{" "}
          {t("home_banner_body")}
        </p>
      </div>

      <section className="mt-10 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xs sm:p-10 space-y-6">
        <p className="inline-flex items-center rounded-full bg-[var(--accent)]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
          {t("home_eyebrow")}
        </p>
        <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-5xl">
          {t("home_title")}
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-[var(--muted)] sm:text-lg">
          {t("home_subtitle")}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href="/guide"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--accent-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
          >
            {t("home_cta_guide")}
          </Link>
          <Link
            href="/law"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--surface-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            {t("home_cta_law")}
          </Link>
          <Link
            href="/evaluation"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 py-3 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--foreground)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            {t("home_cta_eval")}
          </Link>
        </div>
      </section>

      <section className="mt-10 grid gap-5 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 transition-colors hover:border-[var(--accent)]/40">
          <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent)]/12 text-sm font-bold text-[var(--accent)]">
            01
          </div>
          <h2 className="text-base font-semibold text-[var(--foreground)]">
            {t("home_card1_title")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            {t("home_card1_body")}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 transition-colors hover:border-[var(--accent)]/40">
          <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent)]/12 text-sm font-bold text-[var(--accent)]">
            02
          </div>
          <h2 className="text-base font-semibold text-[var(--foreground)]">
            {t("home_card2_title")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            {t("home_card2_body")}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 transition-colors hover:border-[var(--accent)]/40">
          <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent)]/12 text-sm font-bold text-[var(--accent)]">
            03
          </div>
          <h2 className="text-base font-semibold text-[var(--foreground)]">
            {t("home_card3_title")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            {t("home_card3_body")}
          </p>
        </div>
      </section>
    </div>
  );
}
