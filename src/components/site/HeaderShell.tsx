"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Sticky header that gains a background and shadow after scrolling.
 * The blur lives on a pseudo-element: a backdrop-filter on the header itself would
 * become the containing block of the fixed mobile menu and clip it to the header.
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-[background-color,box-shadow] duration-500",
        "before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:transition-opacity before:duration-500 before:backdrop-blur-md",
        scrolled ? "bg-cream-50/90 shadow-[0_1px_0_rgb(226_211_183/0.8)] before:opacity-100" : "bg-cream-50 before:opacity-0",
      )}
    >
      {children}
    </header>
  );
}
