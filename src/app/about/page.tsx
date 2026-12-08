import fs from "node:fs";
import path from "node:path";

function readSourceMd(): string {
  const p = path.resolve(process.cwd(), "data/raw/SOURCE.md");
  if (!fs.existsSync(p)) return "Source record not found.";
  return fs.readFileSync(p, "utf-8");
}

export default function AboutPage() {
  const sourceText = readSourceMd();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
          About &amp; Limitations
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          How LabourLens works
        </h1>
      </div>

      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-semibold">Method Summary</h2>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          LabourLens combines a structured applicability gate (Articles 2 and 3),
          chapter-scoped hybrid search (BM25 keyword matching + Gemini text
          embeddings fused with Reciprocal Rank Fusion), and a deterministic
          citation verifier. Every claim in the final answer is checked against
          the parsed text of Labour Proclamation No. 1156/2019; claims whose
          quotes or article numbers do not verify are removed before display.
        </p>
      </section>

      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-semibold">Privacy &amp; API Usage</h2>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          Your question is sent to Google&apos;s Gemini API to generate the
          answer. Do not enter names, ID numbers, employer names or other
          identifying details. User profiles remain in browser memory only and
          are never stored or logged on the server.
        </p>
      </section>

      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-semibold">Data Source</h2>
        <pre className="whitespace-pre-wrap rounded-lg bg-[var(--surface-muted)] p-4 font-mono text-xs text-[var(--foreground)]">
          {sourceText}
        </pre>
      </section>

      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-semibold">Known Limitations</h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-[var(--muted)]">
          <li>
            <strong>English translation:</strong> This tool uses the English
            column of the Federal Negarit Gazette. Under Ethiopian law, the
            Amharic text is authoritative in case of discrepancy.
          </li>
          <li>
            <strong>Parsing may contain errors:</strong> The 193 articles were
            extracted programmatically from the two-column PDF; original PDF
            kerning and spelling quirks are preserved verbatim.
          </li>
          <li>
            <strong>Small evaluation set:</strong> Current evaluation metrics
            and confidence intervals come from a small scenario set and should
            be interpreted as preliminary.
          </li>
          <li>
            <strong>Single-reviewer rules:</strong> Time-limit and checklist
            rules in <code className="font-mono text-xs">data/rules/</code>{" "}
            carry a <code className="font-mono text-xs">verified: false</code>{" "}
            flag until reviewed; unverified rules are labelled in the UI.
          </li>
          <li>
            <strong>Regulations and directives not included:</strong> Council of
            Ministers Regulations, Ministry directives, collective agreements,
            and Federal Supreme Court Cassation decisions are not included.
          </li>
        </ul>
      </section>
    </div>
  );
}
