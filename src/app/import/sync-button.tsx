"use client";

import { useEffect, useRef } from "react";
import { bookmarkletHref } from "@/lib/bookmarklet.ts";

// React blocks javascript: links in JSX, so the bookmarklet URL is set directly on the element.
export default function SyncButton() {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    link.current?.setAttribute("href", bookmarkletHref(window.location.origin));
  }, []);
  return (
    <a
      ref={link}
      onClick={(e) => {
        e.preventDefault();
        alert("Drag this button to your bookmarks bar, then click the bookmark while you're on Prosple or JobStreet.");
      }}
      className="inline-flex h-12 cursor-grab items-center gap-2 rounded-full bg-[var(--tint)] px-6 text-[17px] font-semibold text-white shadow-lg shadow-blue-500/20 active:scale-[.97]"
      title="Drag me to your bookmarks bar"
    >
      ⟳ Sync job boards
    </a>
  );
}
