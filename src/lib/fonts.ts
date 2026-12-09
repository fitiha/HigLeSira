import { Plus_Jakarta_Sans, Source_Sans_3 } from "next/font/google";
import localFont from "next/font/local";

export const bodyFont = Source_Sans_3({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

export const headingFont = Plus_Jakarta_Sans({
  variable: "--font-heading",
  subsets: ["latin"],
  display: "swap",
});

export const amharicFont = localFont({
  src: [
    {
      path: "../../public/fonts/Brqie_Regular_1592f9c7b4.ttf",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-amharic",
  display: "swap",
  fallback: ["Noto Sans Ethiopic", "Abyssinica SIL", "sans-serif"],
});
