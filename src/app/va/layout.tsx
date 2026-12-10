import { Pixelify_Sans, Zen_Maru_Gothic } from "next/font/google";
import "./garden.css";

// Pixel display face for headings and buttons, a soft rounded face for reading. VA Garden only.
const display = Pixelify_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-display" });
const body = Zen_Maru_Gothic({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-body" });

export default function VaLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${display.variable} ${body.variable}`}>{children}</div>;
}
