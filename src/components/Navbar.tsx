"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useT } from "@/i18n/context";

export function Navbar() {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { lang, setLang, t } = useT();

  useEffect(() => {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    let saved: string | null = null;
    try {
      saved = localStorage.getItem("labourlens-theme");
    } catch {
      // Ignore storage errors
    }
    const isDark = saved ? saved === "dark" : prefersDark;
    document.documentElement.classList.toggle("dark", isDark);
    const id = requestAnimationFrame(() => setDark(isDark));
    return () => cancelAnimationFrame(id);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("labourlens-theme", next ? "dark" : "light");
    } catch {
      // Ignore storage errors
    }
  };

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname?.startsWith(href));

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          aria-label="HigLeSira — ህግ ለሥራ"
          className="flex items-center gap-2.5 font-semibold text-[var(--foreground)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-white">
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3v18" />
              <path d="M5 7h14" />
              <path d="M3 14l2-7 2 7a2.5 2.5 0 0 1-4 0z" />
              <path d="M17 14l2-7 2 7a2.5 2.5 0 0 1-4 0z" />
              <path d="M8 21h8" />
            </svg>
          </span>
          <span className="text-base sm:text-lg font-bold" lang="am">
            ህግ ለሥራ
          </span>
        </Link>

        {/* Desktop nav: Guide, Law, More dropdown */}
        <nav
          aria-label="Primary"
          className="hidden sm:flex items-center gap-1"
        >
          <Link
            href="/guide"
            className={`min-h-[40px] inline-flex items-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              isActive("/guide")
                ? "bg-[var(--accent)]/12 text-[var(--accent)]"
                : "text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
            }`}
          >
            {t("nav_guide")}
          </Link>
          <Link
            href="/law"
            className={`min-h-[40px] inline-flex items-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              isActive("/law")
                ? "bg-[var(--accent)]/12 text-[var(--accent)]"
                : "text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
            }`}
          >
            {t("nav_law")}
          </Link>

          <div className="relative">
            <button
              type="button"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((v) => !v)}
              className="min-h-[40px] inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <span>{t("nav_more")}</span>
              <span aria-hidden="true" className="text-xs">
                ▾
              </span>
            </button>
            {moreOpen && (
              <div className="absolute right-0 mt-1 w-44 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1 shadow-md">
                <Link
                  href="/evaluation"
                  onClick={() => setMoreOpen(false)}
                  className="block rounded-md px-3 py-2 text-sm text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
                >
                  {t("nav_evaluation")}
                </Link>
                <Link
                  href="/about"
                  onClick={() => setMoreOpen(false)}
                  className="block rounded-md px-3 py-2 text-sm text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
                >
                  {t("nav_about")}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    toggleTheme();
                    setMoreOpen(false);
                  }}
                  className="w-full rounded-md px-3 py-2 text-left text-sm text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
                >
                  {dark ? t("nav_light") : t("nav_dark")}
                </button>
              </div>
            )}
          </div>
        </nav>

        {/* Always-reachable language switch + mobile menu button */}
        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label={t("nav_lang_switch_label")}
            className="inline-flex shrink-0 items-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
              lang="en"
              className={`min-h-[34px] rounded px-2.5 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                lang === "en"
                  ? "bg-[var(--surface)] text-[var(--foreground)]"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("am")}
              aria-pressed={lang === "am"}
              lang="am"
              className={`min-h-[34px] rounded px-2.5 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                lang === "am"
                  ? "bg-[var(--surface)] text-[var(--foreground)]"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              አማርኛ
            </button>
          </div>

          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="sm:hidden min-h-[38px] rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            {t("nav_menu")}
          </button>
        </div>
      </div>

      {/* Compact mobile drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile"
          className="sm:hidden border-t border-[var(--border)] bg-[var(--surface)] px-4 py-2 space-y-1"
        >
          <Link
            href="/guide"
            onClick={() => setMobileMenuOpen(false)}
            className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
          >
            {t("nav_guide")}
          </Link>
          <Link
            href="/law"
            onClick={() => setMobileMenuOpen(false)}
            className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
          >
            {t("nav_law")}
          </Link>
          <Link
            href="/evaluation"
            onClick={() => setMobileMenuOpen(false)}
            className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
          >
            {t("nav_evaluation")}
          </Link>
          <Link
            href="/about"
            onClick={() => setMobileMenuOpen(false)}
            className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
          >
            {t("nav_about")}
          </Link>
          <button
            type="button"
            onClick={() => {
              toggleTheme();
              setMobileMenuOpen(false);
            }}
            className="flex min-h-[44px] w-full items-center rounded-md px-3 text-left text-sm font-medium text-[var(--muted)] hover:bg-[var(--surface-muted)]"
          >
            {dark ? t("nav_light") : t("nav_dark")}
          </button>
        </nav>
      )}
    </header>
  );
}
