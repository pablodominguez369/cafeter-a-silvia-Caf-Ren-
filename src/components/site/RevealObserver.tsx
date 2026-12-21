"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const SELECTOR = "[data-reveal]:not(.is-visible)";

/**
 * Adds "is-visible" to [data-reveal] elements when they enter the viewport.
 * A MutationObserver also picks up elements rendered later (menu filters,
 * gallery categories), so nothing stays hidden after client-side updates.
 */
export function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!("IntersectionObserver" in window) || reduceMotion) {
      const showAll = () => document.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => el.classList.add("is-visible"));
      showAll();
      const mutations = new MutationObserver(showAll);
      mutations.observe(document.body, { childList: true, subtree: true });
      return () => mutations.disconnect();
    }

    const observed = new WeakSet<Element>();
    const intersections = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            intersections.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    const observeNew = () => {
      document.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => {
        if (observed.has(el)) return;
        observed.add(el);
        intersections.observe(el);
      });
    };

    observeNew();
    let frame = 0;
    const mutations = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(observeNew);
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      intersections.disconnect();
    };
  }, [pathname]);

  return null;
}
