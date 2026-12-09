"use client";

import { useEffect, useState } from "react";
import { useAdaptive } from "@/adapt/AdaptiveContext";
import { formatProfileSummary, hasActiveProfile } from "@/adapt/userModel";
import { useT } from "@/i18n/context";

export function TailoredBar({
  onClear,
}: {
  onClear?: () => void;
}) {
  const { t } = useT();
  const { userModel, session, clearAllSession } = useAdaptive();
  const [deviceMode, setDeviceMode] = useState<"Desktop" | "Mobile">("Desktop");

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const update = () => setDeviceMode(mq.matches ? "Mobile" : "Desktop");
    const raf = requestAnimationFrame(update);
    mq.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(raf);
      mq.removeEventListener("change", update);
    };
  }, []);

  const active = hasActiveProfile(userModel);
  if (!active && session.openedArticles.length === 0) return null;

  const summary = formatProfileSummary(userModel);

  return (
    <div
      data-tailored-bar="true"
      className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent)]/8 px-3.5 py-2 text-xs"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-block h-2 w-2 rounded-full bg-[var(--accent)]" />
        <span className="font-semibold text-[var(--foreground)]">
          {t("adapt_tailored_for", { summary })}
        </span>
        <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] text-[var(--muted)] border border-[var(--border)]">
          {t("adapt_device_mode", { mode: deviceMode })}
        </span>
      </div>
      <button
        type="button"
        onClick={() => {
          clearAllSession();
          onClear?.();
        }}
        className="font-medium text-[var(--muted)] underline hover:text-[var(--foreground)]"
      >
        {t("adapt_clear_session")}
      </button>
    </div>
  );
}
