"use client";

import { useState } from "react";
import { useAdaptive } from "@/adapt/AdaptiveContext";
import { explainPipelineAdaptation } from "@/adapt/userModel";
import { useT } from "@/i18n/context";
import type { PipelineResult } from "@/lib/generate";
import type { ContractType, Role, Tenure, WorkType } from "@/lib/profile";

interface ProfilePanelProps {
  result: PipelineResult;
  onRerunWithModel: () => void;
  onClearSession: () => void;
}

export function ProfilePanel({
  result,
  onRerunWithModel,
  onClearSession,
}: ProfilePanelProps) {
  const { t } = useT();
  const { userModel, updateExplicit, exportTraceJson } = useAdaptive();
  const [open, setOpen] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false);

  const sourceLabel = (src: string) =>
    src === "stated by user"
      ? t("adapt_source_stated")
      : src === "inferred from answers"
      ? t("adapt_source_inferred")
      : t("adapt_source_default");

  const explanations = explainPipelineAdaptation(userModel, {
    gateResult: result.gate_result?.result ?? "unclear",
    chaptersDisplay: result.chapters_display,
    rulesUsedCount: result.rules_used?.length ?? 0,
  });

  const handleDownloadTrace = () => {
    const blob = new Blob([exportTraceJson()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "higlesira-session-trace.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="no-print space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          id="profile-panel-toggle"
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] hover:border-[var(--accent)]"
        >
          {t("adapt_profile_btn")}
        </button>
        <button
          type="button"
          onClick={onClearSession}
          className="min-h-[38px] rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--muted)] underline hover:text-[var(--foreground)]"
        >
          {t("adapt_clear_session")}
        </button>
      </div>

      {open && (
        <div
          data-adapt-panel="profile"
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-4 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--foreground)]">
              {t("adapt_profile_title")}
            </h3>
            <button
              id="profile-why-toggle"
              type="button"
              aria-expanded={whyOpen}
              onClick={() => setWhyOpen((v) => !v)}
              className="font-semibold text-[var(--accent)] underline"
            >
              {t("adapt_why_btn")}
            </button>
          </div>

          {/* Chips with source & inline edit */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="block text-[11px] text-[var(--muted)]">
                role ({sourceLabel(userModel.role.source)})
              </span>
              <select
                aria-label="Edit role"
                value={userModel.role.value}
                onChange={(e) => updateExplicit("role", e.target.value as Role)}
                className="min-h-[36px] w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-1 text-xs"
              >
                <option value="worker">worker</option>
                <option value="employer">employer</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[11px] text-[var(--muted)]">
                work_type ({sourceLabel(userModel.work_type.source)})
              </span>
              <select
                id="profile-edit-work-type"
                aria-label="Edit work type"
                value={userModel.work_type.value}
                onChange={(e) =>
                  updateExplicit("work_type", e.target.value as WorkType)
                }
                className="min-h-[36px] w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-1 text-xs"
              >
                <option value="regular_employee">regular_employee</option>
                <option value="household_or_private_service">
                  household_or_private_service
                </option>
                <option value="managerial_employee">managerial_employee</option>
                <option value="public_or_security_service_or_judge">
                  public_or_security_service_or_judge
                </option>
                <option value="independent_contractor">
                  independent_contractor
                </option>
                <option value="trainee_or_education_contract">
                  trainee_or_education_contract
                </option>
                <option value="religious_or_charitable_org">
                  religious_or_charitable_org
                </option>
                <option value="diplomatic_or_international_org">
                  diplomatic_or_international_org
                </option>
                <option value="other_unsure">other_unsure</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[11px] text-[var(--muted)]">
                contract_type ({sourceLabel(userModel.contract_type.source)})
              </span>
              <select
                aria-label="Edit contract type"
                value={userModel.contract_type.value}
                onChange={(e) =>
                  updateExplicit("contract_type", e.target.value as ContractType)
                }
                className="min-h-[36px] w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-1 text-xs"
              >
                <option value="indefinite">indefinite</option>
                <option value="fixed_term">fixed_term</option>
                <option value="task_based">task_based</option>
                <option value="probation">probation</option>
                <option value="unsure">unsure</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[11px] text-[var(--muted)]">
                tenure ({sourceLabel(userModel.tenure.source)})
              </span>
              <select
                aria-label="Edit tenure"
                value={userModel.tenure.value}
                onChange={(e) =>
                  updateExplicit("tenure", e.target.value as Tenure)
                }
                className="min-h-[36px] w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-1 text-xs"
              >
                <option value="under_3_months">under_3_months</option>
                <option value="3_to_12_months">3_to_12_months</option>
                <option value="1_to_5_years">1_to_5_years</option>
                <option value="over_5_years">over_5_years</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--muted)]">
            <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-1">
              situations: {userModel.situations.value.join(", ")} (
              {sourceLabel(userModel.situations.source)})
            </span>
            <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-1">
              detail_level: {userModel.detail_level.value} (
              {sourceLabel(userModel.detail_level.source)})
            </span>
          </div>

          {whyOpen && (
            <ul
              data-adapt-why="list"
              lang="en"
              className="rounded-lg bg-[var(--surface-muted)] p-3 space-y-1.5 text-xs text-[var(--foreground)]"
            >
              {explanations.map((item, i) => (
                <li key={i}>
                  <strong>{item.attribute}:</strong> {item.effect}
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
            <button
              id="profile-rerun-btn"
              type="button"
              onClick={onRerunWithModel}
              className="min-h-[38px] rounded-lg bg-[var(--accent)] px-3.5 py-1.5 font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              {t("adapt_apply_rerun")}
            </button>
            <button
              type="button"
              onClick={handleDownloadTrace}
              className="min-h-[36px] rounded-md border border-[var(--border)] px-3 py-1 font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
            >
              {t("adapt_export_trace")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
