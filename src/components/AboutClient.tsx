"use client";

import { useT } from "@/i18n/context";

export function AboutClient({ sourceText }: { sourceText: string }) {
  const { t } = useT();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
          {t("about_eyebrow")}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          {t("about_title")}
        </h1>
      </div>

      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-semibold">{t("about_method_heading")}</h2>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          {t("about_method_body")}
        </p>
      </section>

      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-semibold">{t("about_privacy_heading")}</h2>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          {t("privacy_notice_api")} {t("privacy_notice_browser")}
        </p>
      </section>

      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-semibold">{t("about_source_heading")}</h2>
        <pre
          lang="en"
          className="whitespace-pre-wrap rounded-lg bg-[var(--surface-muted)] p-4 font-mono text-xs text-[var(--foreground)]"
        >
          {sourceText}
        </pre>
      </section>

      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-semibold">{t("about_limits_heading")}</h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-[var(--muted)]">
          <li>
            <strong>{t("about_limit_1_label")}</strong> {t("about_limit_1_body")}
          </li>
          <li>
            <strong>{t("about_limit_2_label")}</strong> {t("about_limit_2_body")}
          </li>
          <li>
            <strong>{t("about_limit_3_label")}</strong> {t("about_limit_3_body")}
          </li>
          <li>
            <strong>{t("about_limit_4_label")}</strong> {t("about_limit_4_body")}
          </li>
          <li>
            <strong>{t("about_limit_5_label")}</strong> {t("about_limit_5_body")}
          </li>
        </ul>
      </section>
    </div>
  );
}
