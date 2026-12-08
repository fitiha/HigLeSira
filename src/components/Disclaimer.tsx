import fs from "node:fs";
import path from "node:path";

function readSourceInfo(): { source: string; date: string } {
  const p = path.resolve(process.cwd(), "data/raw/SOURCE.md");
  if (!fs.existsSync(p)) {
    return { source: "Federal Negarit Gazette (Proclamation No. 1156/2019)", date: "unknown" };
  }
  const raw = fs.readFileSync(p, "utf-8");
  const srcMatch = raw.match(/\*\*Source:\*\*\s*(.+)/);
  const dateMatch = raw.match(/\*\*Download Date:\*\*\s*(.+)/);
  return {
    source: srcMatch ? srcMatch[1].trim() : "Abyssinia Law",
    date: dateMatch ? dateMatch[1].trim() : "unknown",
  };
}

export function Disclaimer() {
  const { source, date } = readSourceInfo();

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-6 text-xs text-[var(--muted)]">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 space-y-2">
        <p className="font-semibold text-[var(--foreground)]">
          Legal information, not legal advice.
        </p>
        <p>
          LabourLens helps you find relevant articles of Ethiopia&apos;s Labour
          Proclamation No. 1156/2019. Always verify your specific situation with
          the local labour office or a qualified legal professional. The Amharic
          text published in the Federal Negarit Gazette is authoritative; this
          tool uses an English translation.
        </p>
        <p className="text-[11px]">
          Law text source: {source} (downloaded {date}).
        </p>
      </div>
    </footer>
  );
}
