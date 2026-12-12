import { Sour_Gummy, Zen_Maru_Gothic } from "next/font/google";
import type { Viewport } from "next";
import "./garden.css";

// Safari tints its bars with this, so the page blends in on her phone.
export const viewport: Viewport = { themeColor: "#fff0f5" };

// Chunky, playful but easy-to-read face for headings and buttons (a pixel font was too hard to read), soft rounded face for reading.
const display = Sour_Gummy({ subsets: ["latin"], variable: "--font-display" });
const body = Zen_Maru_Gothic({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-body" });

export default function VaLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${display.variable} ${body.variable}`}>{children}</div>;
}
