"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useT } from "@/i18n/context";

export function Navbar() {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  const { lang, setLang, t } = useT();

  const navLinks = [
    { href: "/guide", label: t("nav_guide") },
    { href: "/law", label: t("nav_law") },
    { href: "/evaluation", label: t("nav_evaluation") },
    { href: "/about", label: t("nav_about") },
  ];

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

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:flex-nowrap sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-semibold tracking-tight text-[var(--foreground)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-xs font-bold text-white shadow-xs">
            HL
          </span>
          <span className="text-base sm:text-lg" lang="en">
            HigLeSira
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="order-last flex w-full items-center justify-between gap-1 border-t border-[var(--border)]/60 pt-2 sm:order-none sm:w-auto sm:flex-1 sm:justify-end sm:border-t-0 sm:pt-0 sm:gap-1.5"
        >
          {navLinks.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname?.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-md px-2 py-1.5 text-xs sm:px-2.5 sm:text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  active
                    ? "bg-[var(--accent)]/12 text-[var(--accent)]"
                    : "text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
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
              className={`rounded px-2 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                lang === "en"
                  ? "bg-[var(--surface)] text-[var(--foreground)] shadow-xs"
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
              className={`rounded px-2 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                lang === "am"
                  ? "bg-[var(--surface)] text-[var(--foreground)] shadow-xs"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              አማርኛ
            </button>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dark ? t("nav_switch_to_light") : t("nav_switch_to_dark")}
            className="shrink-0 rounded-md border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            {dark ? t("nav_light") : t("nav_dark")}
          </button>
        </div>
      </div>
    </header>
  );
}
