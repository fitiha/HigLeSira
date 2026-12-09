import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import { Suspense } from "react";
import { Disclaimer } from "@/components/Disclaimer";
import { Navbar } from "@/components/Navbar";
import { I18nProvider } from "@/i18n/context";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const naelGoh = localFont({
  src: [
    {
      path: "../../public/fonts/Nael_Goh_Regular_8a16f3f517.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/Nael_Goh_Extra_Bold_de0f7b46b6.ttf",
      weight: "800",
      style: "normal",
    },
  ],
  variable: "--font-amharic",
  display: "swap",
  fallback: ["Noto Sans Ethiopic", "Abyssinica SIL", "sans-serif"],
});

export const metadata: Metadata = {
  title: "HigLeSira — Ethiopian Labour Proclamation No. 1156/2019 Guide",
  description:
    "Understand Ethiopia's Labour Proclamation No. 1156/2019, personalized to your situation with every claim linked to the exact article.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${naelGoh.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <I18nProvider>
          <Suspense fallback={<div className="h-14 border-b border-[var(--border)] bg-[var(--surface)]" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1">{children}</main>
          <Disclaimer />
        </I18nProvider>
      </body>
    </html>
  );
}
