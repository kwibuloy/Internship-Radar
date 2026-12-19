import Link from "next/link";
import { CLOUD, HEART, PixelEdge, SPARKLE, Sprite, Tree } from "./pixel.tsx";

// Sparkles stay in the empty side lanes, so they never land on text. Phones have no room for them.
const SPARKLES = [
  { top: 150, left: "4%", d: 0, show: "hidden sm:block" },
  { top: 270, left: "93%", d: 0.5, show: "hidden sm:block" },
  { top: 380, left: "7%", d: 1, show: "hidden sm:block" },
  { top: 400, left: "89%", d: 0.8, show: "hidden sm:block" },
];

// The pixel garden at the top. The real page and its loading skeleton both use it, so nothing jumps when jobs arrive.
// Kept short so the first jobs are close: words, search, then the dog, with trees at the edges.
export default function Hero({ action, dog, search, counter }: { action: React.ReactNode; dog: React.ReactNode; search: React.ReactNode; counter: React.ReactNode }) {
  return (
    <section className="sky relative overflow-hidden">
      <span className="drift absolute top-[92px]" style={{ animationDuration: "70s", animationDelay: "-20s" }} aria-hidden>
        <Sprite {...CLOUD} px={5} />
      </span>
      {SPARKLES.map((s, i) => (
        <span key={i} className={`twinkle absolute ${s.show}`} style={{ top: s.top, left: s.left, animationDelay: `${s.d}s` }} aria-hidden>
          <Sprite {...SPARKLE} px={3} />
        </span>
      ))}

      <nav className="relative z-10 mx-auto flex max-w-5xl items-center justify-between px-5 pt-5">
        <span className="flex items-center gap-2 font-display text-[22px] font-bold text-[var(--hot)]">
          <Sprite {...HEART} px={3} /> VA Garden
        </span>
        <div className="flex items-center gap-3">
          <Link href="/" className="hidden h-11 items-center px-2 font-display text-[15px] text-[var(--label-2)] hover:text-[var(--hot-deep)] sm:flex">
            Back to Radar
          </Link>
          {action}
        </div>
      </nav>

      <div className="relative z-10 mx-auto max-w-3xl px-5 pb-16 pt-8 text-center sm:pb-48 sm:pt-14">
        <h1 className="font-display text-[44px] font-bold leading-[1.02] text-[var(--ink)] sm:text-[68px]">
          Hi love,
          <br />
          <span className="text-[var(--hot)]">para sayo to.</span>
        </h1>
        {search}
        <p className="mt-4 font-display text-[15px] text-[var(--label-2)]">{counter}</p>
        {dog}
      </div>

      {/* Smaller trees on phones, so they stay beside the dog instead of under the words. */}
      <span className="sway absolute bottom-6 left-[-16px] sm:hidden" aria-hidden>
        <Tree seed={1} px={4} />
      </span>
      <span className="sway absolute bottom-6 right-[-12px] sm:hidden" style={{ animationDelay: "1.2s" }} aria-hidden>
        <Tree seed={3} px={4} />
      </span>
      <span className="sway absolute bottom-6 hidden sm:left-[2%] sm:block" aria-hidden>
        <Tree seed={1} px={7} />
      </span>
      <span className="sway absolute bottom-6 left-[22%] hidden lg:block" style={{ animationDelay: "0.7s" }} aria-hidden>
        <Tree seed={2} px={4} />
      </span>
      <span className="sway absolute bottom-6 hidden sm:right-[3%] sm:block" style={{ animationDelay: "1.2s" }} aria-hidden>
        <Tree seed={3} px={6} />
      </span>
      <span className="sway absolute bottom-6 right-[22%] hidden lg:block" style={{ animationDelay: "0.3s" }} aria-hidden>
        <Tree seed={0} px={3} />
      </span>
      <PixelEdge color="var(--hot)" className="absolute inset-x-0 bottom-0 h-10 w-full" />
    </section>
  );
}
