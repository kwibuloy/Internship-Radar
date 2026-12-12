"use client";

import { DOG, Sprite } from "./pixel.tsx";

// If the page breaks, she gets a friendly message and one clear button instead of a blank screen.
export default function GardenError({ retry }: { error: Error; retry: () => void }) {
  return (
    <div className="garden sky flex min-h-screen items-center justify-center p-5">
      <div role="alert" className="px flex max-w-md flex-col items-center p-8 text-center">
        <span className="bob block">
          <Sprite {...DOG} px={5} />
        </span>
        <h1 className="mt-4 font-display text-[26px] font-bold text-[var(--ink)]">Oops, something broke.</h1>
        <p className="mt-2 text-[16px] text-[var(--label-2)]">Your saved jobs are safe. Try again, and tell me if it keeps happening.</p>
        <button onClick={() => retry()} className="px-btn hot mt-5 h-12 px-8 text-[17px]">
          Try again
        </button>
      </div>
    </div>
  );
}
