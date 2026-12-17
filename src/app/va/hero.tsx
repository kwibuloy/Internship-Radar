import Link from "next/link";
import { CLOUD, HEART, PixelEdge, SPARKLE, Sprite, Tree } from "./pixel.tsx";

// Sparkles stay in the empty side lanes, so they never land on text. Phones only have room beside "Hi love,".
const SPARKLES = [
  { top: 158, left: "7%", d: 0, show: "sm:hidden" },
  { top: 144, left: "86%", d: 0.5, show: "sm:hidden" },
  { top: 150, left: "4%", d: 0, show: "hidden sm:block" },
  { top: 270, left: "93%", d: 0.5, show: "hidden sm:block" },
  { top: 380, left: "7%", d: 1, show: "hidden sm:block" },
  { top: 400, left: "89%", d: 0.8, show: "hidden sm:block" },
];

// The pixel garden at the top. The real page and its loading skeleton both use it, so nothing jumps when jobs arrive.
// Lanes from top to bottom: nav, big cloud, words and search, small clouds, trees. Each keeps to its own space.
export default function Hero({ action, dog, search, counter }: { action: React.ReactNode; dog: React.ReactNode; search: React.ReactNode; counter: React.ReactNode }) {
  return (
    <section className="sky relative overflow-hidden">
      <span className="drift absolute top-[92px]" style={{ animationDuration: "70s", animationDelay: "-20s" }} aria-hidden>
        <Sprite {...CLOUD} px={5} />
      </span>
      <span className="drift absolute bottom-[204px]" style={{ animationDuration: "95s", animationDelay: "-60s" }} aria-hidden>
        <Sprite {...CLOUD} px={4} />
      </span>
      <span className="drift absolute bottom-[150px]" style={{ animationDuration: "120s", animationDelay: "-25s" }} aria-hidden>
        <Sprite {...CLOUD} px={3} />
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

      <div className="relative z-10 mx-auto max-w-3xl px-5 pb-64 pt-20 text-center">
        <h1 className="font-display text-[44px] font-bold leading-[1.02] text-[var(--ink)] sm:text-[68px]">
          Hi love,
          <br />
          <span className="text-[var(--hot)]">para sayo to.</span>
        </h1>
        {dog}
        {search}
        <p className="mt-4 font-display text-[15px] text-[var(--label-2)]">{counter}</p>
      </div>

      <span className="sway absolute bottom-6 left-[-30px] sm:left-[2%]" aria-hidden>
        <Tree seed={1} px={7} />
      </span>
      <span className="sway absolute bottom-6 left-[22%] hidden lg:block" style={{ animationDelay: "0.7s" }} aria-hidden>
        <Tree seed={2} px={4} />
      </span>
      <span className="sway absolute bottom-6 right-[-20px] sm:right-[3%]" style={{ animationDelay: "1.2s" }} aria-hidden>
        <Tree seed={3} px={6} />
      </span>
      <span className="sway absolute bottom-6 right-[22%] hidden lg:block" style={{ animationDelay: "0.3s" }} aria-hidden>
        <Tree seed={0} px={3} />
      </span>
      <PixelEdge color="var(--hot)" className="absolute inset-x-0 bottom-0 h-10 w-full" />
    </section>
  );
}
