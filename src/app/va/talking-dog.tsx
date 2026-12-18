"use client";

import { useEffect, useState } from "react";
import { DOG, HEART, Sprite } from "./pixel.tsx";

// What the Shih Tzu says. Taglish, sweet, a little makulit. Tap the dog for the next line.
const LINES = [
  "Arf! Hi love! Tara, hanap tayo ng work mo!",
  "Pag may bet ka, pindutin mo lang yung Save ha.",
  "Kaya mo yan! Ang galing galing mo kaya.",
  "Pag may nanghingi ng bayad for training, scam yan. Takbo!",
  "Pahinga ka rin ha, wag puro apply. Kain ka muna.",
  "May interview ka na? Chika mo agad sa boyfriend mo!",
  "Bago yung mga jobs dito araw-araw, kusa lang nag-a-update.",
  "Arf arf! (Ibig sabihin: proud kami sayo.)",
];

// The bubble, the dog and the hearts. Every line is laid out invisibly in the same spot, so the bubble is always
// as tall as the longest one and the page below never moves while she reads.
export function DogStage({ children, onTap }: { children: React.ReactNode; onTap?: () => void }) {
  const Tap = onTap ? "button" : "div";
  return (
    <div className="relative mx-auto mt-6 flex w-fit flex-col items-center">
      <Tap onClick={onTap} className="px px-soft relative mb-9 w-[min(300px,80vw)] px-4 py-3 text-left" aria-label={onTap ? "Next message" : undefined}>
        <span className="grid font-display text-[18px] font-medium leading-snug text-[var(--ink)]">
          {LINES.map((l) => (
            <span key={l} className="invisible [grid-area:1/1]" aria-hidden>
              {l}▌
            </span>
          ))}
          <span className="self-center [grid-area:1/1]">{children}</span>
        </span>
        {/* Pixel tail pointing down at the dog */}
        <span className="absolute -bottom-[12px] left-1/2 h-2 w-4 -translate-x-1/2 bg-white shadow-[4px_0_0_0_var(--ink),-4px_0_0_0_var(--ink),0_4px_0_0_var(--ink)]" aria-hidden />
      </Tap>
      <Tap onClick={onTap} className="hop block" aria-label={onTap ? "Pet the dog for another message" : undefined}>
        <Sprite {...DOG} px={6} />
      </Tap>
      <span className="float-up pointer-events-none absolute bottom-8 left-2 sm:-left-8" aria-hidden>
        <Sprite {...HEART} px={2} />
      </span>
      <span className="float-up pointer-events-none absolute bottom-10 right-2 sm:-right-8" style={{ animationDelay: "1.6s" }} aria-hidden>
        <Sprite {...HEART} px={2} />
      </span>
    </div>
  );
}

export default function TalkingDog() {
  // The first line is there in full from the start, so she can read it straight away. A new line comes only when
  // she taps the dog, then types itself out.
  const [line, setLine] = useState(0);
  const [typed, setTyped] = useState(LINES[0].length);
  const text = LINES[line];
  const typing = typed < text.length;

  useEffect(() => {
    if (!typing) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setTyped(still ? text.length : typed + 1), 28);
    return () => clearTimeout(t);
  }, [typed, text, typing]);

  function next() {
    setLine((l) => (l + 1) % LINES.length);
    setTyped(0);
  }

  return (
    <DogStage onTap={next}>
      <span aria-hidden>
        {text.slice(0, typed)}
        {typing && <span className="blink">▌</span>}
      </span>
      <span className="sr-only" aria-live="polite">
        {text}
      </span>
    </DogStage>
  );
}
