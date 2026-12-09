"use client";

import { useT } from "@/i18n/context";

export function DisclaimerClient({
  source,
  date,
}: {
  source: string;
  date: string;
}) {
  const { lang, t } = useT();

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-6 text-xs text-[var(--muted)]">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 space-y-2">
        <p className="font-semibold text-[var(--foreground)]">
          {t("legal_disclaimer_title")}
        </p>
        <p className="leading-relaxed">{t("legal_disclaimer_body")}</p>
        <p className="text-[11px]">{t("legal_source_line", { source, date })}</p>
        {lang === "am" && (
          <p className="text-[11px] text-amber-700 dark:text-amber-300">
            {t("am_machine_translated_notice")}
          </p>
        )}
      </div>
    </footer>
  );
}
