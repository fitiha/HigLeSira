import Link from "next/link";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
        <span className="font-semibold">Legal information, not legal advice.</span>{" "}
        Every claim is linked to an article of Ethiopia&apos;s Labour
        Proclamation No. 1156/2019 and checked against the parsed law text.
      </div>

      <section className="mt-8 space-y-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
          Ethiopia · Labour Proclamation No. 1156/2019
        </p>
        <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-5xl">
          Understand your workplace rights and obligations, article by article.
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-[var(--muted)] sm:text-lg">
          LabourLens helps workers and small employers in Ethiopia check whether
          the Labour Proclamation applies to their work, find the exact
          articles that govern their situation, and see practical next steps
          with verifiable citations.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href="/guide"
            className="inline-flex items-center justify-center rounded-lg bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--accent-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
          >
            Start Situation Guide
          </Link>
          <Link
            href="/law"
            className="inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--surface-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            Browse Law Explorer
          </Link>
          <Link
            href="/evaluation"
            className="inline-flex items-center justify-center rounded-lg px-4 py-3 text-sm font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            View Evaluation
          </Link>
        </div>
      </section>

      <section className="mt-14 grid gap-6 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-sm font-semibold text-[var(--foreground)]">
            1. Applicability First
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            Before giving any rights summary, LabourLens checks Articles 2 and 3
            to see whether the Proclamation covers your type of work or if a
            separate regulation may apply.
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-sm font-semibold text-[var(--foreground)]">
            2. Verbatim Evidence
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            Every key point links to a clickable article chip. Open the
            evidence drawer to read the exact sub-article text side by side.
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-sm font-semibold text-[var(--foreground)]">
            3. Privacy-Preserving
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            Your profile stays in browser memory only. Questions sent to the
            API are never stored or logged on the server.
          </p>
        </div>
      </section>
    </div>
  );
}
