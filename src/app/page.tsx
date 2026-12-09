"use client";

import Link from "next/link";
import { useT } from "@/i18n/context";

export default function HomePage() {
  const { t } = useT();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-16 space-y-10">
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
