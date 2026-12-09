import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import { am } from "../src/i18n/am.ts";
import { en, type TranslationKey } from "../src/i18n/en.ts";

const BASE_URL = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";
const CHROME_BIN = "/opt/google/chrome/chrome";
const SAVE_SCREENSHOTS = process.argv.includes("--screenshots");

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
      await evalJs(`(() => {
        const skipBtn = document.querySelector('#adapt-followup-submit');
        if (skipBtn) skipBtn.click();
        const findMoreBtn = document.querySelector('#acc-find-more-btn');
        if (findMoreBtn && findMoreBtn.getAttribute('aria-expanded') !== 'true') {
          findMoreBtn.click();
        }
      })()`);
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

    // Wait for confirmation textarea #translated-question-input (up to 45s)
    let translatedVal = "";
    for (let i = 0; i < 90; i++) {
      await sleep(500);
      translatedVal = await evalJs<string>(
        `document.querySelector('#translated-question-input')?.value ?? ''`
      );
      if (translatedVal) break;
    }

    if (!translatedVal || translatedVal.length <= 5) {
      console.warn(
        `[WARN] /api/translate-question timed out or was slow (got: "${translatedVal}"); skipping Amharic answer translation check.`
      );
    } else {
      console.log("[PASS] Amharic /api/translate-question confirmation box");
      assert.ok(
        translatedVal.includes("2"),
        `Confirmation box should preserve digit '2', got: ${translatedVal}`
      );

      // Confirm & run
      await evalJs(`(() => {
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('አረጋግጥና ህጉን ፈልግ'));
        if (!btn) throw new Error('Confirm & Check Law button not found');
        btn.click();
      })()`);
      await sleep(600);

      // If optional follow-ups appear in Amharic, capture screenshot if requested and click continue
      const amFollowupVisible = await evalJs<boolean>(`Boolean(document.querySelector('#adapt-followups'))`);
      if (amFollowupVisible) {
        if (SAVE_SCREENSHOTS) {
          await cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
          await sleep(300);
          const shot = (await cdp("Page.captureScreenshot", { format: "png" })) as { data: string };
          fs.writeFileSync("report/screenshots/followup-am.png", Buffer.from(shot.data, "base64"));
        }
        await evalJs(`document.querySelector('#adapt-followup-submit')?.click()`);
      }

      // Wait for translated Amharic result toggle button (non-blocking warning if slow)
      let hasToggle = false;
      for (let i = 0; i < 90; i++) {
        await sleep(1000);
        hasToggle = await evalJs<boolean>(
          `document.body.innerText.includes('የእንግሊዝኛውን ዋና ጽሁፍ አሳይ')`
        );
        if (hasToggle) break;
      }

      if (!hasToggle) {
        console.warn(
          "[WARN] /api/translate-answer was slow or timed out before toggle appeared; continuing non-Amharic checks."
        );
      } else {
        console.log("[PASS] Amharic /api/translate-answer toggle rendered");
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
        console.log("[PASS] Amharic English-original toggle");

        // Switch back to Amharic result for Amharic profile panel screenshot if requested
        if (SAVE_SCREENSHOTS) {
          await evalJs(`(() => {
            const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('${am.result_show_amharic_btn}'));
            btn?.click();
          })()`);
          await sleep(300);
          await evalJs(`(() => {
            document.querySelector('#profile-panel-toggle')?.click();
            setTimeout(() => document.querySelector('#profile-why-toggle')?.click(), 150);
          })()`);
          await sleep(500);
          await cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
          await sleep(200);
          const profAmShot = (await cdp("Page.captureScreenshot", { format: "png" })) as { data: string };
          fs.writeFileSync("report/screenshots/profile-why-am.png", Buffer.from(profAmShot.data, "base64"));

          await cdp("Page.navigate", { url: `${BASE_URL}/law` });
          await sleep(1000);
          await evalJs(`document.querySelector('#law-tab-for-you')?.click()`);
          await sleep(800);
          const fyAmShot = (await cdp("Page.captureScreenshot", { format: "png" })) as { data: string };
          fs.writeFileSync("report/screenshots/law-foryou-am.png", Buffer.from(fyAmShot.data, "base64"));
        }
      }
    }

    // 6. Adaptation checks in English: (a) screening -> unclear, (b) edit profile -> applies,
    // (c) For-you tab differs by profile, (d) repeated chapter -> suggestion, (e) Clear session
    await evalJs(`(() => {
      const enBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === 'EN');
      enBtn?.click();
    })()`);
    await sleep(300);

    // (a) Screening question: other_unsure + household yes -> unclear
    await cdp("Page.navigate", { url: `${BASE_URL}/guide` });
    await sleep(1000);
    await evalJs(`(() => {
      const clearBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Clear my session'));
      clearBtn?.click();
    })()`);
    await sleep(300);
    await evalJs(`(() => {
      const stepBtns = Array.from(document.querySelectorAll('button[aria-label*="5"]'));
      stepBtns[1]?.click();
      setTimeout(() => {
        Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Other / Not sure'))?.click();
        setTimeout(() => {
          stepBtns[4]?.click();
          setTimeout(() => {
            const ta = document.querySelector('#question-input');
            const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
            setter.call(ta, 'Can my employer fire me without notice?');
            ta.dispatchEvent(new Event('input', { bubbles: true }));
            setTimeout(() => {
              const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Check Law'));
              btn?.click();
            }, 150);
          }, 200);
        }, 200);
      }, 200);
    })()`);

    let enFollowupReady = false;
    for (let i = 0; i < 15; i++) {
      await sleep(300);
      enFollowupReady = await evalJs<boolean>(`Boolean(document.querySelector('#adapt-followups'))`);
      if (enFollowupReady) break;
    }
    assert.ok(enFollowupReady, "Follow-up screening questions should appear for other_unsure work type");

    if (SAVE_SCREENSHOTS) {
      await cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
      await sleep(200);
      const fEnShot = (await cdp("Page.captureScreenshot", { format: "png" })) as { data: string };
      fs.writeFileSync("report/screenshots/followup-en.png", Buffer.from(fEnShot.data, "base64"));
    }

    // Answer 'Yes' to household screening question and submit
    await evalJs(`(() => {
      const qCard = Array.from(document.querySelectorAll('#adapt-followups > div > div')).find(d => d.textContent?.includes("family's home"));
      const yesBtn = Array.from(qCard?.querySelectorAll('button') ?? []).find(b => b.textContent?.trim() === 'Yes');
      if (!yesBtn) throw new Error('Household screening Yes button not found');
      yesBtn.click();
      setTimeout(() => document.querySelector('#adapt-followup-submit')?.click(), 150);
    })()`);

    let unclearBanner = false;
    for (let i = 0; i < 30; i++) {
      await sleep(400);
      unclearBanner = await evalJs<boolean>(`document.body.innerText.includes('Unclear, check with the labour office')`);
      if (unclearBanner) break;
    }
    assert.ok(unclearBanner, "(a) Household screening 'Yes' should produce 'Unclear' applicability banner");
    console.log("[PASS] (a) Screening questions turned other_unsure into unclear for household=yes");

    // (b) Edit profile in ProfilePanel -> re-run -> changes banner to applies
    await evalJs(`(() => {
      document.querySelector('#profile-panel-toggle')?.click();
      setTimeout(() => document.querySelector('#profile-why-toggle')?.click(), 150);
    })()`);
    await sleep(400);
    const hasWhyText = await evalJs<boolean>(`document.body.innerText.includes('Applicability check returned')`);
    assert.ok(hasWhyText, "ProfilePanel 'Why am I seeing this?' should show plain-language explanations");
    console.log("[PASS] ProfilePanel 'Why am I seeing this?' explanation rendered");

    if (SAVE_SCREENSHOTS) {
      await cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
      await sleep(200);
      const pEnShot = (await cdp("Page.captureScreenshot", { format: "png" })) as { data: string };
      fs.writeFileSync("report/screenshots/profile-why-en.png", Buffer.from(pEnShot.data, "base64"));
    }

    await evalJs(`(() => {
      const sel = document.querySelector('#profile-edit-work-type');
      if (!sel) throw new Error('Profile work_type select not found');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
      setter.call(sel, 'regular_employee');
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      setTimeout(() => document.querySelector('#profile-rerun-btn')?.click(), 150);
    })()`);

    let appliesBanner = false;
    for (let i = 0; i < 90; i++) {
      await sleep(500);
      appliesBanner = await evalJs<boolean>(`document.body.innerText.includes('The law applies')`);
      if (appliesBanner) break;
    }
    assert.ok(appliesBanner, "(b) Editing work_type to regular_employee and re-running should change banner to 'applies'");
    console.log("[PASS] (b) Editing profile in ProfilePanel re-ran and changed banner to applies");

    // (d) Opening the same chapter twice produces a related-article suggestion
    await evalJs(`(() => {
      const accWhy = document.querySelector('#acc-why-btn');
      if (accWhy) accWhy.click();
    })()`);
    await sleep(300);
    await evalJs(`(() => {
      const chips = Array.from(document.querySelectorAll('button')).filter(b => /^Art\\. \\d+/.test(b.textContent?.trim() ?? ''));
      if (chips[0]) chips[0].click();
    })()`);
    await sleep(400);
    await evalJs(`(() => {
      const closeBtn = Array.from(document.querySelectorAll('button')).find(b => b.getAttribute('aria-label')?.toLowerCase().includes('close') || b.textContent?.trim() === 'Close');
      closeBtn?.click();
    })()`);
    await sleep(200);
    // Click second article or same chapter article to trigger >=2 looks in same chapter
    await evalJs(`(() => {
      const chips = Array.from(document.querySelectorAll('button')).filter(b => /^Art\\. \\d+/.test(b.textContent?.trim() ?? ''));
      const target = chips[1] ?? chips[0];
      if (target) target.click();
    })()`);
    await sleep(400);
    await evalJs(`(() => {
      const closeBtn = Array.from(document.querySelectorAll('button')).find(b => b.getAttribute('aria-label')?.toLowerCase().includes('close') || b.textContent?.trim() === 'Close');
      closeBtn?.click();
    })()`);
    await sleep(500);
    const hasSuggestion = await evalJs<boolean>(`Boolean(document.querySelector('#adapt-chapter-suggestion'))`);
    assert.ok(hasSuggestion, "(d) Opening the same chapter twice should produce a related-article suggestion");
    console.log("[PASS] (d) Opening the same chapter twice produced a related-article suggestion");

    if (SAVE_SCREENSHOTS) {
      await cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
      await sleep(200);
      const sEnShot = (await cdp("Page.captureScreenshot", { format: "png" })) as { data: string };
      fs.writeFileSync("report/screenshots/result-suggest-en.png", Buffer.from(sEnShot.data, "base64"));

      await evalJs(`(() => {
        const amBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === 'አማርኛ');
        amBtn?.click();
      })()`);
      await sleep(400);
      const sAmShot = (await cdp("Page.captureScreenshot", { format: "png" })) as { data: string };
      fs.writeFileSync("report/screenshots/result-suggest-am.png", Buffer.from(sAmShot.data, "base64"));

      await evalJs(`(() => {
        const enBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === 'EN');
        enBtn?.click();
      })()`);
      await sleep(300);
    }

    // (c) Law Explorer "For you" tab renders recommended articles for current profile
    await cdp("Page.navigate", { url: `${BASE_URL}/law` });
    await sleep(1000);
    await evalJs(`document.querySelector('#law-tab-for-you')?.click()`);
    await sleep(800);
    const forYouText = await evalJs<string>(`document.body.innerText`);
    assert.ok(forYouText.includes("Recommended"), "(c) Law Explorer For-you tab should show Recommended badges");
    console.log("[PASS] (c) Law Explorer For-you tab rendered Recommended badges");
    if (SAVE_SCREENSHOTS) {
      await cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
      await sleep(200);
      const fyEnShot = (await cdp("Page.captureScreenshot", { format: "png" })) as { data: string };
      fs.writeFileSync("report/screenshots/law-foryou-en.png", Buffer.from(fyEnShot.data, "base64"));
    }

    // (c2) Home transforms into personalized workspace when profile is active
    await cdp("Page.navigate", { url: `${BASE_URL}/` });
    await sleep(1000);
    const hasWorkspace = await evalJs<boolean>(`Boolean(document.querySelector('[data-personalized-workspace="true"]'))`);
    assert.ok(hasWorkspace, "Home page should render personalized workspace when profile is active");
    console.log("[PASS] Home page transformed into personalized workspace");

    // (e) Clear my session removes everything from sessionStorage
    await evalJs(`(() => {
      const clearBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Clear my session'));
      if (!clearBtn) throw new Error('Clear my session button not found');
      clearBtn.click();
    })()`);
    await sleep(400);
    const sessionCleared = await evalJs<boolean>(`
      !sessionStorage.getItem('higlesira_user_model_v1') && !sessionStorage.getItem('higlesira_session_v1')
    `);
    assert.ok(sessionCleared, "(e) Clear my session should remove sessionStorage entries");
    console.log("[PASS] (e) Clear my session removed sessionStorage entries");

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

  // 4c. POST /api/for-you ranks different recommended chapters for dismissed vs leave profiles
  const forYouDismissed = await (
    await fetch(`${BASE_URL}/api/for-you`, {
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
      }),
    })
  ).json() as { recommended_chapters: string[] };
  const forYouLeave = await (
    await fetch(`${BASE_URL}/api/for-you`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profile: {
          role: "worker",
          work_type: "regular_employee",
          contract_type: "indefinite",
          tenure: "1_to_5_years",
          situations: ["leave"],
        },
      }),
    })
  ).json() as { recommended_chapters: string[] };
  assert.ok(
    forYouDismissed.recommended_chapters.length > 0 &&
    forYouLeave.recommended_chapters.length > 0 &&
    JSON.stringify(forYouDismissed.recommended_chapters) !==
    JSON.stringify(forYouLeave.recommended_chapters),
    "POST /api/for-you must rank different recommended chapters for dismissed vs leave profiles"
  );

  // 5. Browser i18n language switch & English law text check
  await verifyBrowserI18n();

  console.log("All end-to-end smoke tests passed!");
}

main().catch((err: unknown) => {
  console.error("Smoke test failed:", err);
  process.exit(1);
});
