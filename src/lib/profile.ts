export const ROLES = ["worker", "employer"] as const;
export type Role = (typeof ROLES)[number];

export const WORK_TYPES = [
  "regular_employee",
  "household_or_private_service",
  "managerial_employee",
  "public_or_security_service_or_judge",
  "independent_contractor",
  "trainee_or_education_contract",
  "religious_or_charitable_org",
  "diplomatic_or_international_org",
  "other_unsure",
] as const;
export type WorkType = (typeof WORK_TYPES)[number];

export const CONTRACT_TYPES = [
  "indefinite",
  "fixed_term",
  "task_based",
  "probation",
  "unsure",
] as const;
export type ContractType = (typeof CONTRACT_TYPES)[number];

export const TENURES = [
  "under_3_months",
  "3_to_12_months",
  "1_to_5_years",
  "over_5_years",
] as const;
export type Tenure = (typeof TENURES)[number];

export const SITUATIONS = [
  "dismissed",
  "unpaid_wages",
  "overtime",
  "leave",
  "resigning",
  "pregnancy_maternity",
  "injury",
  "other",
] as const;
export type Situation = (typeof SITUATIONS)[number];

export interface UserProfile {
  role: Role;
  work_type: WorkType;
  contract_type: ContractType;
  tenure: Tenure;
  situations: Situation[];
  free_text?: string;
}

function isOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[]
): value is T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value);
}

export function validateProfile(input: unknown): UserProfile {
  if (typeof input !== "object" || input === null) {
    throw new Error("Profile must be a non-null object.");
  }

  const obj = input as Record<string, unknown>;

  if (!isOneOf(obj.role, ROLES)) {
    throw new Error(`Invalid role: ${String(obj.role)}. Expected one of ${ROLES.join(", ")}.`);
  }
  if (!isOneOf(obj.work_type, WORK_TYPES)) {
    throw new Error(`Invalid work_type: ${String(obj.work_type)}.`);
  }
  if (!isOneOf(obj.contract_type, CONTRACT_TYPES)) {
    throw new Error(`Invalid contract_type: ${String(obj.contract_type)}.`);
  }
  if (!isOneOf(obj.tenure, TENURES)) {
    throw new Error(`Invalid tenure: ${String(obj.tenure)}.`);
  }
  if (!Array.isArray(obj.situations) || obj.situations.length === 0) {
    throw new Error("situations must be a non-empty array.");
  }
  for (const s of obj.situations) {
    if (!isOneOf(s, SITUATIONS)) {
      throw new Error(`Invalid situation: ${String(s)}.`);
    }
  }
  if (obj.free_text !== undefined && typeof obj.free_text !== "string") {
    throw new Error("free_text must be a string when provided.");
  }

  return {
    role: obj.role,
    work_type: obj.work_type,
    contract_type: obj.contract_type,
    tenure: obj.tenure,
    situations: Array.from(new Set(obj.situations)),
    ...(obj.free_text !== undefined ? { free_text: obj.free_text.trim() } : {}),
  };
}
