import assert from "node:assert/strict";

const BASE_URL = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";

async function main(): Promise<void> {
  // 1. Home page
  const homeRes = await fetch(`${BASE_URL}/`);
  assert.equal(homeRes.status, 200, "Home page should return 200");
  const homeHtml = await homeRes.text();
  assert.ok(
    homeHtml.includes("Legal information, not legal advice"),
    "Home page should display legal information disclaimer"
  );

  // 2. Housemaid case -> unclear, no rights advice (empty checklist & deadlines)
  const housemaidRes = await fetch(`${BASE_URL}/api/answer`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      profile: {
        role: "worker",
        work_type: "household_or_private_service",
        contract_type: "unsure",
        tenure: "3_to_12_months",
        situations: ["other"],
      },
      question: "Does Ethiopian labour law cover a housemaid?",
    }),
  });
  assert.equal(housemaidRes.status, 200, "Housemaid /api/answer should return 200");
  const housemaidData = (await housemaidRes.json()) as {
    answer: {
      applies: string;
      checklist: unknown[];
      deadlines: unknown[];
      key_points: { article: number }[];
    };
  };
  assert.equal(housemaidData.answer.applies, "unclear");
  assert.equal(housemaidData.answer.checklist.length, 0);
  assert.equal(housemaidData.answer.deadlines.length, 0);
  assert.ok(housemaidData.answer.key_points.some((k) => k.article === 3));

  // 3. Dismissal case -> applies: yes, verified citations
  const dismissalRes = await fetch(`${BASE_URL}/api/answer`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      profile: {
        role: "worker",
        work_type: "regular_employee",
        contract_type: "indefinite",
        tenure: "1_to_5_years",
        situations: ["dismissed"],
      },
      question: "My employer dismissed me without notice after 2 years.",
    }),
  });
  assert.equal(dismissalRes.status, 200, "Dismissal /api/answer should return 200");
  const dismissalData = (await dismissalRes.json()) as {
    answer: { applies: string; key_points: { article: number; quote: string }[] };
    verifier_report: { fabricated_citations: number; passed_citations: number };
  };
  assert.equal(dismissalData.answer.applies, "yes");
  assert.ok(dismissalData.answer.key_points.length > 0);
  assert.equal(dismissalData.verifier_report.fabricated_citations, 0);

  // 4. Law Explorer opens Article 3
  const art3Api = await fetch(`${BASE_URL}/api/article/3`);
  assert.equal(art3Api.status, 200, "/api/article/3 should return 200");
  const art3Json = (await art3Api.json()) as { article_number: number; title: string };
  assert.equal(art3Json.article_number, 3);
  assert.ok(art3Json.title.includes("Scope of Application"));

  const art3Page = await fetch(`${BASE_URL}/law/3`);
  assert.equal(art3Page.status, 200, "/law/3 should return 200");
  const art3Html = await art3Page.text();
  assert.ok(art3Html.includes("Scope of Application"));

  console.log("All end-to-end smoke tests passed!");
}

main().catch((err: unknown) => {
  console.error("Smoke test failed:", err);
  process.exit(1);
});
