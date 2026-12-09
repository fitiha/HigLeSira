"use client";

import { useT } from "@/i18n/context";

export interface SourceItem {
  label: string;
  value: string;
}

function renderValueWithLinks(val: string) {
  const parts = val.split(/(https?:\/\/[^\s)]+)/g);
  return parts.map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a
        key={i}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[var(--accent)] underline break-all hover:text-[var(--accent-hover)]"
      >
        {part}
      </a>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export function AboutClient({ sourceItems }: { sourceItems: SourceItem[] }) {
  const { t } = useT();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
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

      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <h2 className="text-lg font-semibold">{t("about_source_heading")}</h2>
        {sourceItems.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">Source record not found.</p>
        ) : (
          <dl lang="en" className="divide-y divide-[var(--border)] text-sm">
            {sourceItems.map((item) => (
              <div
                key={item.label}
                className="py-2.5 first:pt-0 last:pb-0 sm:grid sm:grid-cols-3 sm:gap-4"
              >
                <dt className="font-semibold text-[var(--foreground)]">
                  {item.label}
                </dt>
                <dd className="mt-0.5 text-[var(--muted)] sm:col-span-2 sm:mt-0">
                  {renderValueWithLinks(item.value)}
                </dd>
              </div>
            ))}
          </dl>
        )}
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
