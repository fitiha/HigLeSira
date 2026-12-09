import fs from "node:fs";
import path from "node:path";
import { assessApplicability } from "../src/lib/applicability.ts";
import type {
  ContractType,
  Role,
  Situation,
  Tenure,
  UserProfile,
  WorkType,
} from "../src/lib/profile.ts";
import { scopedSearch } from "../src/lib/scopedSearch.ts";

interface Scenario {
  id: string;
  split: string;
  topic: string;
  role: Role;
  work_type: WorkType;
  contract_type: ContractType;
  tenure: Tenure;
  situations: Situation[];
  question: string;
  gold_articles: number[];
  applies: "yes" | "no" | "unclear";
}

interface RuleRecord {
  id: string;
  enabled?: boolean;
  conditions?: {
    role?: string;
    work_type?: string;
    contract_type?: string;
    tenure?: string | string[];
    situations?: string[];
  };
}

const WORK_TYPE_TARGETS: WorkType[] = [
  "managerial_employee",
  "household_or_private_service",
  "public_or_security_service_or_judge",
  "independent_contractor",
  "trainee_or_education_contract",
];

const ALL_SITUATIONS: Situation[] = [
  "dismissed",
  "unpaid_wages",
  "overtime",
  "leave",
  "resigning",
  "pregnancy_maternity",
  "injury",
  "other",
];

const ALL_CONTRACTS: ContractType[] = [
  "indefinite",
  "fixed_term",
  "task_based",
  "probation",
  "unsure",
];

const ALL_TENURES: Tenure[] = [
  "under_3_months",
  "3_to_12_months",
  "1_to_5_years",
  "over_5_years",
];

function ruleMatchesProfile(
  rule: RuleRecord,
  profile: UserProfile,
  activeTopics: string[]
): boolean {
  const c = rule.conditions ?? {};
  if (c.role && c.role !== profile.role) return false;
  if (c.work_type && c.work_type !== profile.work_type) return false;
  if (c.contract_type && c.contract_type !== profile.contract_type) return false;
  if (c.tenure) {
    const allowed = Array.isArray(c.tenure) ? c.tenure : [c.tenure];
    if (!allowed.includes(profile.tenure)) return false;
  }
  if (c.situations && c.situations.length > 0) {
    const topicSet = new Set([...profile.situations, ...activeTopics]);
    if (!c.situations.some((s) => topicSet.has(s))) return false;
  }
  return true;
}

function jaccard(a: number[], b: number[]): number {
  const sa = new Set(a);
  const sb = new Set(b);
  if (sa.size === 0 && sb.size === 0) return 1;
  let inter = 0;
  for (const x of sa) {
    if (sb.has(x)) inter++;
  }
  const union = sa.size + sb.size - inter;
  return union === 0 ? 1 : inter / union;
}

function sameArray<T>(a: T[], b: T[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function sameSet(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...new Set(a)].sort((x, y) => x - y);
  const sb = [...new Set(b)].sort((x, y) => x - y);
  return sameArray(sa, sb);
}

async function evaluateProfile(
  profile: UserProfile,
  question: string,
  timeLimits: RuleRecord[],
  checklists: RuleRecord[]
) {
  const gate = assessApplicability(profile);
  if (gate.result !== "applies") {
    return {
      gate: gate.result,
      chapters: [] as string[],
      top5: [] as number[],
      top1: null as number | null,
      timeRules: [] as string[],
      checklistRules: [] as string[],
    };
  }
  const scoped = await scopedSearch(profile, question, { topK: 5 });
  const top5 = scoped.hybridTop.slice(0, 5).map((h) => h.article_number);
  const timeRules = timeLimits
    .filter(
      (r) =>
        r.enabled !== false && ruleMatchesProfile(r, profile, scoped.route.topics)
    )
    .map((r) => r.id)
    .sort();
  const checklistRules = checklists
    .filter(
      (r) =>
        r.enabled !== false && ruleMatchesProfile(r, profile, scoped.route.topics)
    )
    .map((r) => r.id)
    .sort();
  return {
    gate: gate.result,
    chapters: [...scoped.route.chapters].sort(),
    top5,
    top1: top5[0] ?? null,
    timeRules,
    checklistRules,
  };
}

async function main(): Promise<void> {
  const cacheDir = path.resolve(process.cwd(), "data/cache");
  const cacheBefore = fs.existsSync(cacheDir)
    ? fs.readdirSync(cacheDir).length
    : 0;

  const scenarios = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), "data/eval/scenarios.json"),
      "utf-8"
    )
  ) as Scenario[];
  const timeLimits = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), "data/rules/time_limits.json"),
      "utf-8"
    )
  ) as RuleRecord[];
  const checklists = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), "data/rules/checklists.json"),
      "utf-8"
    )
  ) as RuleRecord[];

  type AttrName = "role" | "work_type" | "situations" | "contract_type" | "tenure";
  interface VariantRecord {
    scenario_id: string;
    attribute: AttrName;
    from_value: string;
    to_value: string;
    orig_gate: string;
    new_gate: string;
    gate_changed: boolean;
    chapters_changed: boolean;
    top5_changed: boolean;
    top1_changed: boolean;
    rules_changed: boolean;
    checklist_changed: boolean;
    top5_jaccard: number;
  }

  const variants: VariantRecord[] = [];
  let expectedCheckTotal = 0;
  let expectedCheckPassed = 0;
  const expectedExceptions: string[] = [];

  for (const s of scenarios) {
    const origProfile: UserProfile = {
      role: s.role,
      work_type: s.work_type,
      contract_type: s.contract_type,
      tenure: s.tenure,
      situations: s.situations,
    };
    const base = await evaluateProfile(
      origProfile,
      s.question,
      timeLimits,
      checklists
    );

    const pushVariant = async (
      attribute: AttrName,
      fromVal: string,
      toVal: string,
      p: UserProfile
    ) => {
      const res = await evaluateProfile(p, s.question, timeLimits, checklists);
      const rec: VariantRecord = {
        scenario_id: s.id,
        attribute,
        from_value: fromVal,
        to_value: toVal,
        orig_gate: base.gate,
        new_gate: res.gate,
        gate_changed: res.gate !== base.gate,
        chapters_changed: !sameArray(res.chapters, base.chapters),
        top5_changed: !sameSet(res.top5, base.top5),
        top1_changed: res.top1 !== base.top1,
        rules_changed: !sameArray(res.timeRules, base.timeRules),
        checklist_changed: !sameArray(res.checklistRules, base.checklistRules),
        top5_jaccard: jaccard(base.top5, res.top5),
      };
      variants.push(rec);

      if (
        attribute === "work_type" &&
        base.gate === "applies" &&
        (toVal === "managerial_employee" ||
          toVal === "household_or_private_service")
      ) {
        expectedCheckTotal++;
        if (res.gate === "does_not_apply" || res.gate === "unclear") {
          expectedCheckPassed++;
        } else {
          expectedExceptions.push(`${s.id}->${toVal}(gate=${res.gate})`);
        }
      }
    };

    // 1. role
    const otherRole: Role = s.role === "worker" ? "employer" : "worker";
    await pushVariant("role", s.role, otherRole, {
      ...origProfile,
      role: otherRole,
    });

    // 2. work_type (from regular_employee)
    if (s.work_type === "regular_employee") {
      for (const wt of WORK_TYPE_TARGETS) {
        await pushVariant("work_type", s.work_type, wt, {
          ...origProfile,
          work_type: wt,
        });
      }
    }

    // 3. situations
    const origSitKey = s.situations.join(",");
    for (const sit of ALL_SITUATIONS) {
      if (s.situations.length === 1 && s.situations[0] === sit) continue;
      await pushVariant("situations", origSitKey, sit, {
        ...origProfile,
        situations: [sit],
      });
    }

    // 4. contract_type
    for (const ct of ALL_CONTRACTS) {
      if (ct === s.contract_type) continue;
      await pushVariant("contract_type", s.contract_type, ct, {
        ...origProfile,
        contract_type: ct,
      });
    }

    // 5. tenure
    for (const ten of ALL_TENURES) {
      if (ten === s.tenure) continue;
      await pushVariant("tenure", s.tenure, ten, {
        ...origProfile,
        tenure: ten,
      });
    }
  }

  const cacheAfter = fs.existsSync(cacheDir)
    ? fs.readdirSync(cacheDir).length
    : 0;
  const newCacheEntries = cacheAfter - cacheBefore;

  const attrs: AttrName[] = [
    "role",
    "work_type",
    "situations",
    "contract_type",
    "tenure",
  ];
  const summaryRows = attrs.map((attr) => {
    const sub = variants.filter((v) => v.attribute === attr);
    const n = sub.length;
    const share = (fn: (v: VariantRecord) => boolean) =>
      n === 0 ? 0 : sub.filter(fn).length / n;
    const meanJaccard =
      n === 0
        ? 1
        : sub.reduce((acc, v) => acc + v.top5_jaccard, 0) / n;
    return {
      attribute: attr,
      n_variants: n,
      gate_changed: Number(share((v) => v.gate_changed).toFixed(4)),
      chapters_changed: Number(share((v) => v.chapters_changed).toFixed(4)),
      top5_changed: Number(share((v) => v.top5_changed).toFixed(4)),
      top1_changed: Number(share((v) => v.top1_changed).toFixed(4)),
      rules_changed: Number(share((v) => v.rules_changed).toFixed(4)),
      checklist_changed: Number(share((v) => v.checklist_changed).toFixed(4)),
      mean_top5_jaccard: Number(meanJaccard.toFixed(4)),
    };
  });

  // Extract role instruction lines from prompts/v3_full.txt
  const v3Prompt = fs.readFileSync(
    path.resolve(process.cwd(), "prompts/v3_full.txt"),
    "utf-8"
  );
  const roleInstructionLines = v3Prompt
    .split(/\r?\n/)
    .filter((ln) => /If role is "(worker|employer)"/.test(ln))
    .map((ln) => ln.trim());

  const outDir = path.resolve(process.cwd(), "results/adaptation");
  fs.mkdirSync(outDir, { recursive: true });

  fs.writeFileSync(
    path.join(outDir, "profile_sensitivity.json"),
    JSON.stringify(
      {
        new_cache_entries_created: newCacheEntries,
        summary: summaryRows,
        expected_work_type_gate_change: {
          total: expectedCheckTotal,
          passed: expectedCheckPassed,
          rate:
            expectedCheckTotal === 0
              ? 1
              : Number((expectedCheckPassed / expectedCheckTotal).toFixed(4)),
          exceptions: expectedExceptions,
        },
        role_instruction_differences: roleInstructionLines,
        variants,
      },
      null,
      2
    ),
    "utf-8"
  );

  const csvLines = [
    "attribute,n_variants,gate_changed,chapters_changed,top5_changed,top1_changed,rules_changed,checklist_changed,mean_top5_jaccard",
    ...summaryRows.map(
      (r) =>
        `${r.attribute},${r.n_variants},${r.gate_changed},${r.chapters_changed},${r.top5_changed},${r.top1_changed},${r.rules_changed},${r.checklist_changed},${r.mean_top5_jaccard}`
    ),
  ];
  fs.writeFileSync(
    path.join(outDir, "sensitivity_summary.csv"),
    csvLines.join("\n") + "\n",
    "utf-8"
  );

  console.log("New cache entries created (new embedding/classification calls):", newCacheEntries);
  console.table(summaryRows);
  console.log(
    `Expected work_type->managerial/household gate change: ${expectedCheckPassed}/${expectedCheckTotal} (${
      expectedCheckTotal ? ((expectedCheckPassed / expectedCheckTotal) * 100).toFixed(1) : 100
    }%) | Exceptions: ${expectedExceptions.length}`
  );
  console.log("Role instruction differences in prompts/v3_full.txt:");
  for (const ln of roleInstructionLines) console.log(" ", ln);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
