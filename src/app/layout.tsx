import type { Metadata } from "next";
import { Suspense } from "react";
import { AdaptiveProvider } from "@/adapt/AdaptiveContext";
import { Disclaimer } from "@/components/Disclaimer";
import { Navbar } from "@/components/Navbar";
import { I18nProvider } from "@/i18n/context";
import { amharicFont, bodyFont, headingFont } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "HigLeSira — Ethiopian Labour Proclamation No. 1156/2019 Guide",
  description:
    "Understand Ethiopia's Labour Proclamation No. 1156/2019, personalized to your situation with every claim linked to the exact article.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bodyFont.variable} ${headingFont.variable} ${amharicFont.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <I18nProvider>
          <AdaptiveProvider>
            <Suspense
              fallback={
                <div className="h-14 border-b border-[var(--border)] bg-[var(--surface)]" />
              }
            >
              <Navbar />
            </Suspense>
            <main className="flex-1">{children}</main>
            <Disclaimer />
          </AdaptiveProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
