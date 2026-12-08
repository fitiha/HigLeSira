export function Disclaimer() {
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
      </div>
    </footer>
  );
}
