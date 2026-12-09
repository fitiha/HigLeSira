import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import { am } from "../src/i18n/am.ts";
import { en, type TranslationKey } from "../src/i18n/en.ts";

const BASE_URL = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";
const CHROME_BIN = "/opt/google/chrome/chrome";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function verifyBrowserI18n(): Promise<void> {
  if (!fs.existsSync(CHROME_BIN)) {
    console.log("Chrome binary not found; skipping browser i18n DOM check.");
    return;
  }

  const port = 9239;
  const userDataDir = "/tmp/chrome-smoke-i18n";
  const chrome = spawn(
    CHROME_BIN,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  try {
    let targets: { type: string; webSocketDebuggerUrl: string }[] = [];
    for (let i = 0; i < 20; i++) {
      await sleep(300);
      try {
        targets = await (
          await fetch(`http://127.0.0.1:${port}/json/list`)
        ).json();
        if (targets.length > 0) break;
      } catch {
        // wait
      }
    }
    const pageTarget = targets.find((t) => t.type === "page") ?? targets[0];
    assert.ok(pageTarget, "Chrome target should open");

    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise<void>((res) => (ws.onopen = () => res()));

    let msgId = 0;
    const pending = new Map<
      number,
      { resolve: (v: unknown) => void; reject: (e: Error) => void }
    >();
    ws.onmessage = (ev) => {
      const data = JSON.parse(String(ev.data)) as {
        id?: number;
        error?: { message: string };
        result?: unknown;
      };
      if (data.id && pending.has(data.id)) {
        const { resolve, reject } = pending.get(data.id)!;
        pending.delete(data.id);
        if (data.error) reject(new Error(data.error.message));
        else resolve(data.result);
      }
    };

    const cdp = (method: string, params: Record<string, unknown> = {}) =>
      new Promise<unknown>((resolve, reject) => {
        const id = ++msgId;
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });

    const evalJs = async <T>(expression: string): Promise<T> => {
      const res = (await cdp("Runtime.evaluate", {
        expression,
        awaitPromise: true,
        returnByValue: true,
      })) as { result?: { value: T } };
      return res.result?.value as T;
    };

    await cdp("Page.enable");
    await cdp("Runtime.enable");
    await cdp("Page.navigate", { url: `${BASE_URL}/` });
    await sleep(1200);

    const initialLang = await evalJs<string>(`document.documentElement.lang`);
    assert.equal(initialLang, "en", "Initial html lang should be en");

    await evalJs(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === 'አማርኛ');
      if (!btn) throw new Error('Amharic toggle button not found');
      btn.click();
    })()`);
    await sleep(400);

    const amLang = await evalJs<string>(`document.documentElement.lang`);
    assert.equal(amLang, "am", "Switching to አማርኛ should update html lang to am");

    const homeAmText = await evalJs<string>(`document.body.innerText`);
    assert.ok(
      homeAmText.includes(am.home_cta_start),
      "Home page should render Amharic CTA text"
    );
    assert.ok(
      homeAmText.includes(am.am_machine_translated_notice),
      "Amharic footer should show machine-translated notice"
    );

    // Navigate to Law Explorer /law/3 and verify UI is Amharic while Article 3 stays English
    await cdp("Page.navigate", { url: `${BASE_URL}/law/3` });
    await sleep(1200);
    const lawState = await evalJs<{
      htmlLang: string;
      text: string;
      articleLang: string | null;
    }>(`(() => ({
      htmlLang: document.documentElement.lang,
      text: document.body.innerText,
      articleLang: document.querySelector('article header')?.getAttribute('lang') ?? null
    }))()`);
    assert.equal(lawState.htmlLang, "am");
    assert.equal(lawState.articleLang, "en", "Article container must stay lang=en");
    assert.ok(
      lawState.text.includes("Scope of Application"),
      "Article 3 text must remain in English"
    );
    assert.ok(
      lawState.text.includes(am.law_text_english_note),
      "Law page should show Amharic note explaining law text is English"
    );

    // Check Article 3 "Show in the official PDF" button shows both EN and AM highlights & PDF link
    await evalJs(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('${am.evidence_show_pdf}') || b.textContent?.includes('Show in the official PDF'));
      if (!btn) throw new Error('Official PDF button not found on /law/3');
      btn.click();
    })()`);
    for (let i = 0; i < 15; i++) {
      await sleep(300);
      const cnt = await evalJs<number>(`document.querySelectorAll('[data-pdf-highlight="en"]').length`);
      if (cnt >= 1) break;
    }
    const pdfViewerState = await evalJs<{
      enCount: number;
      amCount: number;
      pdfHref: string | null;
    }>(`(() => ({
      enCount: document.querySelectorAll('[data-pdf-highlight="en"]').length,
      amCount: document.querySelectorAll('[data-pdf-highlight="am"]').length,
      pdfHref: document.querySelector('a[href*="/law/proclamation_1156_2019.pdf#page="]')?.getAttribute('href') ?? null
    }))()`);
    assert.ok(pdfViewerState.enCount >= 1, "Article 3 official viewer must show English highlight");
    assert.ok(pdfViewerState.amCount >= 1, "Article 3 official viewer must show Amharic highlight");
    assert.equal(pdfViewerState.pdfHref, "/law/proclamation_1156_2019.pdf#page=5", "Article 3 PDF link must open at page 5");

    // Check housemaid result triggers "beyond the explanation" notice with Article 3 highlighted
    await evalJs(`(() => {
      const enBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === 'EN');
      enBtn?.click();
    })()`);
    await sleep(300);
    await cdp("Page.navigate", { url: `${BASE_URL}/guide` });
    await sleep(1000);
    await evalJs(`(() => {
      const stepBtns = Array.from(document.querySelectorAll('button[aria-label*="5"]'));
      stepBtns[1]?.click();
      setTimeout(() => {
        Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Household'))?.click();
        setTimeout(() => {
          stepBtns[4]?.click();
          setTimeout(() => {
            const ta = document.querySelector('#question-input');
            const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
            setter.call(ta, 'Does Ethiopian labour law cover a housemaid?');
            ta.dispatchEvent(new Event('input', { bubbles: true }));
            setTimeout(() => {
              const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Check Law'));
              btn?.click();
            }, 150);
          }, 200);
        }, 200);
      }, 200);
    })()`);
    let beyondReady = false;
    for (let i = 0; i < 30; i++) {
      await sleep(500);
      beyondReady = await evalJs<boolean>(
        `document.body.innerText.includes('Your question may go beyond this explanation') && document.querySelectorAll('[data-pdf-highlight="en"]').length >= 1`
      );
      if (beyondReady) break;
    }
    assert.ok(beyondReady, "Housemaid result should trigger 'beyond this explanation' notice with highlighted PDF preview");

    // Switch back to Amharic for the Amharic confirmation & toggle check
    await evalJs(`(() => {
      const amBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === 'አማርኛ');
      amBtn?.click();
    })()`);
    await sleep(300);

    // Navigate to /guide in Amharic mode, enter Amharic question, confirm translation, and check English toggle
    await cdp("Page.navigate", { url: `${BASE_URL}/guide` });
    await sleep(1200);
    await evalJs(`(() => {
      const stepBtns = Array.from(document.querySelectorAll('button[aria-label*="5"]'));
      stepBtns[4]?.click();
    })()`);
    await sleep(300);
    await evalJs(`(() => {
      const ta = document.querySelector('#question-input');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
      setter.call(ta, 'አሠሪዬ ያለ ማስጠንቀቂያ ከ2 ዓመት በኋላ አሰናበተኝ።');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('ተርጉምና አረጋግጥ'));
      if (!btn) throw new Error('Translate & Review button not found');
      btn.click();
    })()`);

    // Wait for confirmation textarea #translated-question-input
    let translatedVal = "";
    for (let i = 0; i < 30; i++) {
      await sleep(500);
      translatedVal = await evalJs<string>(
        `document.querySelector('#translated-question-input')?.value ?? ''`
      );
      if (translatedVal) break;
    }
    assert.ok(
      translatedVal.length > 5 && translatedVal.includes("2"),
      `Confirmation box should show translated English question with '2', got: ${translatedVal}`
    );

    // Confirm & run
    await evalJs(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('አረጋግጥና ህጉን ፈልግ'));
      if (!btn) throw new Error('Confirm & Check Law button not found');
      btn.click();
    })()`);

    // Wait for translated Amharic result toggle button
    let hasToggle = false;
    for (let i = 0; i < 90; i++) {
      await sleep(1000);
      hasToggle = await evalJs<boolean>(
        `document.body.innerText.includes('የእንግሊዝኛውን ዋና ጽሁፍ አሳይ')`
      );
      if (hasToggle) break;
    }
    assert.ok(hasToggle, "Amharic result should show 'Show English original' toggle");

    // Open "Why" accordion first to verify quotes/chips stayed English
    await evalJs(`(() => {
      const acc = document.querySelector('#acc-why-btn');
      if (acc) acc.click();
    })()`);
    await sleep(300);

    // Verify quotes/chips stayed English while UI has Amharic
    const amResultText = await evalJs<string>(`document.body.innerText`);
    assert.ok(
      amResultText.includes("Art."),
      "Article chips should stay in English form 'Art.'"
    );

    // Click toggle to swap to English original
    await evalJs(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('የእንግሊዝኛውን ዋና ጽሁፍ አሳይ'));
      btn?.click();
    })()`);
    await sleep(300);
    const toggledText = await evalJs<string>(`document.body.innerText`);
    assert.ok(
      toggledText.includes(am.result_show_amharic_btn),
      "Clicking toggle should switch button to 'Show Amharic translation'"
    );

    ws.close();
  } finally {
    chrome.kill("SIGKILL");
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

async function main(): Promise<void> {
  // 0. i18n dictionary completeness check
  const enKeys = Object.keys(en) as TranslationKey[];
  const missingKeys: string[] = [];
  const untranslatedKeys: string[] = [];
  for (const k of enKeys) {
    if (!am[k] || am[k].trim().length === 0) {
      missingKeys.push(k);
    } else if (am[k] === en[k]) {
      untranslatedKeys.push(k);
    }
  }
  console.log(
    `i18n check: ${enKeys.length} keys, missing=${missingKeys.length}, untranslated=${untranslatedKeys.length}`
  );
  if (untranslatedKeys.length > 0) {
    console.log("Untranslated keys:", untranslatedKeys);
  }
  assert.equal(missingKeys.length, 0, "No missing Amharic translation keys");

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
    verifier_report: {
      fabricated_citations: number;
      passed_citations: number;
      removed_count: number;
    };
  };
  assert.equal(dismissalData.answer.applies, "yes");
  assert.ok(dismissalData.answer.key_points.length > 0);
  assert.ok(dismissalData.verifier_report.passed_citations > 0);
  assert.equal(
    dismissalData.verifier_report.fabricated_citations,
    dismissalData.verifier_report.removed_count
  );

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

  // 4b. Lookup API & public PDF
  const lookupRes = await fetch(
    `${BASE_URL}/api/lookup?q=${encodeURIComponent("how many days of annual leave")}`
  );
  assert.equal(lookupRes.status, 200, "/api/lookup should return 200");
  const lookupJson = (await lookupRes.json()) as {
    results: { article_number: number; pages: number[] }[];
  };
  assert.ok(lookupJson.results.length > 0, "/api/lookup should return results");
  assert.ok(
    lookupJson.results.some((r) => r.article_number === 77),
    "/api/lookup for annual leave should include Article 77"
  );

  const pdfHead = await fetch(`${BASE_URL}/law/proclamation_1156_2019.pdf`, {
    method: "HEAD",
  });
  assert.equal(pdfHead.status, 200, "Public PDF file should return 200");

  // 5. Browser i18n language switch & English law text check
  await verifyBrowserI18n();

  console.log("All end-to-end smoke tests passed!");
}

main().catch((err: unknown) => {
  console.error("Smoke test failed:", err);
  process.exit(1);
});
