"use client";

import { useEffect, useState } from "react";
import { DOG, HEART, Sprite } from "./pixel.tsx";

// What the Shih Tzu says. Taglish, sweet, a little makulit. Tap the dog (or wait) for the next line.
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

export default function TalkingDog() {
  const [line, setLine] = useState(0);
  const [typed, setTyped] = useState(0);
  const text = LINES[line];

  // Type the line out letter by letter, then move on to the next one after a pause.
  useEffect(() => {
    if (typed < text.length) {
      const t = setTimeout(() => setTyped(typed + 1), 28);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => next(), 6000);
    return () => clearTimeout(t);
  }, [typed, text]);

  function next() {
    setLine((l) => (l + 1) % LINES.length);
    setTyped(0);
  }

  return (
    <div className="relative mx-auto mt-6 flex w-fit flex-col items-center">
      <button onClick={next} className="px px-soft relative mb-5 min-h-[64px] w-[min(300px,80vw)] px-4 py-3 text-left" aria-live="polite" aria-label="Next message">
        <span className="font-display text-[18px] font-medium leading-snug text-[var(--ink)]">
          {text.slice(0, typed)}
          <span className="blink">▌</span>
        </span>
        <span className="sr-only">{text}</span>
        {/* Pixel tail pointing down at the dog */}
        <span className="absolute -bottom-[12px] left-1/2 h-2 w-4 -translate-x-1/2 bg-white shadow-[4px_0_0_0_var(--ink),-4px_0_0_0_var(--ink),0_4px_0_0_var(--ink)]" aria-hidden />
      </button>
      <button key={line} onClick={next} className="hop block" aria-label="Pet the dog for another message">
        <Sprite {...DOG} px={6} />
      </button>
      <span className="float-up pointer-events-none absolute -left-8 bottom-10" aria-hidden>
        <Sprite {...HEART} px={2} />
      </span>
      <span className="float-up pointer-events-none absolute -right-8 bottom-16" style={{ animationDelay: "1.6s" }} aria-hidden>
        <Sprite {...HEART} px={2} />
      </span>
    </div>
  );
}
