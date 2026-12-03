"use client";

import { useSyncExternalStore } from "react";

// The current time, rounded to the minute and refreshed every minute. Reading the clock directly during
// render is impure (and differs between server and browser); this gives a stable value per minute and uses
// `serverNow` (the snapshot time) for the server render so hydration matches.
let minute = 0;
function current() {
  const m = Math.floor(Date.now() / 60000) * 60000;
  if (m !== minute) minute = m;
  return minute;
}
function subscribe(onChange: () => void) {
  const t = setInterval(onChange, 60000);
  return () => clearInterval(t);
}

export function useNow(serverNow: number) {
  return useSyncExternalStore(subscribe, current, () => serverNow);
}
