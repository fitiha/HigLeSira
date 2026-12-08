import { validateProfile } from "../src/lib/profile.ts";
import { getSituationChapterMap } from "../src/lib/router.ts";
import { scopedSearch } from "../src/lib/scopedSearch.ts";

interface TestCase {
  label: string;
  profile: unknown;
  question: string;
}

const TEST_CASES: TestCase[] = [
  {
    label: "(a) Household worker asking whether the law covers her",
    profile: {
      role: "worker",
      work_type: "household_or_private_service",
      contract_type: "unsure",
      tenure: "3_to_12_months",
      situations: ["other"],
    },
    question: "Does Ethiopian labour law cover a housemaid?",
  },
  {
    label: "(b) Managerial employee asking about overtime",
    profile: {
      role: "worker",
      work_type: "managerial_employee",
      contract_type: "indefinite",
      tenure: "1_to_5_years",
      situations: ["overtime"],
    },
    question: "Am I entitled to overtime pay as a managerial employee?",
  },
  {
    label: "(c) Worker dismissed without notice after 2 years on an indefinite contract",
    profile: {
      role: "worker",
      work_type: "regular_employee",
      contract_type: "indefinite",
      tenure: "1_to_5_years",
      situations: ["dismissed"],
    },
    question: "My employer dismissed me without any notice after 2 years.",
  },
  {
    label: "(d) Worker whose salary has not been paid for three months",
    profile: {
      role: "worker",
      work_type: "regular_employee",
      contract_type: "indefinite",
      tenure: "1_to_5_years",
      situations: ["unpaid_wages"],
    },
    question: "My salary has not been paid for three months. What can I claim?",
  },
  {
    label: "(e) Employer asking how to handle a resignation",
    profile: {
      role: "employer",
      work_type: "regular_employee",
      contract_type: "indefinite",
      tenure: "1_to_5_years",
      situations: ["resigning"],
    },
    question: "A worker wants to resign. How should I handle the resignation and final pay?",
  },
  {
    label: "(f) Pregnant worker asking about leave and job security",
    profile: {
      role: "worker",
      work_type: "regular_employee",
      contract_type: "indefinite",
      tenure: "3_to_12_months",
      situations: ["pregnancy_maternity"],
    },
    question: "I am pregnant. How much maternity leave do I get and am I protected from dismissal?",
  },
];

async function main(): Promise<void> {
  console.log("=== SITUATION -> CHAPTER MAPPING TABLE ===");
  const map = getSituationChapterMap();
  for (const [sit, chapters] of Object.entries(map)) {
    console.log(`  ${sit}: ${chapters.join(" | ")}`);
  }

  for (const tc of TEST_CASES) {
    console.log("\n================================================================");
    console.log(`CASE: ${tc.label}`);
    console.log(`Question: "${tc.question}"`);
    const profile = validateProfile(tc.profile);
    const res = await scopedSearch(profile, tc.question, { topK: 8 });

    console.log(`Applicability Gate: ${res.applicability.result}`);
    console.log(`Gate Reason: ${res.applicability.reason}`);
    console.log(
      `Gate Quotes: ${res.applicability.quotes
        .map((q) => `Art. ${q.sub_article}`)
        .join(", ")}`
    );
    console.log(`Chapters Used: ${res.chapters_display.join(" | ")}`);
    console.log(`Included Coverage Articles (2 & 3): ${res.included_coverage_articles}`);
    if (res.matched_synonyms.length > 0) {
      console.log(`Matched Synonyms: ${res.matched_synonyms.join("; ")}`);
    }

    if (res.applicability.result !== "applies") {
      console.log(
        "[Gate Note] Result is not 'applies' — normal rights generation is blocked; only applicability explanation & quotes should be shown."
      );
    }

    console.log("[Hybrid Top 8]");
    for (const r of res.hybridTop) {
      console.log(
        `  ${r.fused_rank}. Article ${r.article_number}: ${r.title} [bm25_rank=${r.bm25_rank}, vec_rank=${r.vector_rank}, rrf=${r.fused_score.toFixed(5)}]`
      );
    }
  }
}

main().catch((err: unknown) => {
  console.error("Test scoped error:", err);
  process.exit(1);
});
