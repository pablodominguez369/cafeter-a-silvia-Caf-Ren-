"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { Category, Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";
import { ProductRow } from "./ProductRow";
import { cn } from "@/lib/cn";

/** Interactive menu: category filter chips + products grouped by category (photo cards first, then a price list). */
export function MenuBrowser({ categories, products }: { categories: Category[]; products: Product[] }) {
  const t = useTranslations("Menu");
  const [active, setActive] = useState<string>("all");

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) map.set(p.category_id, (map.get(p.category_id) ?? 0) + 1);
    return map;
  }, [products]);

  // Only categories that have products are shown as filters.
  const visibleCategories = categories.filter((c) => (counts.get(c.id) ?? 0) > 0);
  const shownCategories = active === "all" ? visibleCategories : visibleCategories.filter((c) => c.id === active);

  return (
    <div>
      <div
        role="toolbar"
        aria-label={t("filterLabel")}
        className="sticky top-[4.5rem] z-30 -mx-5 overflow-x-auto bg-cream-50/90 px-5 py-4 backdrop-blur-md lg:top-[5.5rem] [scrollbar-width:none] md:mx-0 md:px-0"
      >
        <div className="flex w-max gap-2 md:w-auto md:flex-wrap">
          {[{ id: "all", name: t("all") }, ...visibleCategories].map((c) => {
            const selected = active === c.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setActive(c.id)}
                className={cn(
                  "h-10 whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition-all duration-300",
                  selected
                    ? "border-olive-800 bg-olive-800 text-cream-50"
                    : "border-beige-300 bg-white text-olive-900 hover:border-olive-600",
                )}
              >
                {c.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 space-y-16">
        {shownCategories.map((category) => {
          const items = products.filter((p) => p.category_id === category.id);
          const withImage = items.filter((p) => p.image_url);
          const withoutImage = items.filter((p) => !p.image_url);
          return (
            <section key={category.id} aria-labelledby={`cat-${category.slug}`} className="scroll-mt-40">
              <div className="flex items-baseline justify-between gap-4 border-b border-beige-300 pb-4">
                <h2 id={`cat-${category.slug}`} className="display text-3xl text-olive-950 sm:text-4xl">
                  {category.name}
                </h2>
                <span className="text-sm text-espresso-500">{t("count", { count: items.length })}</span>
              </div>
              {category.description && <p className="mt-3 max-w-2xl text-espresso-700">{category.description}</p>}
              {withImage.length > 0 && (
                <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {withImage.map((p, i) => (
                    <li key={p.id} data-reveal style={{ ["--reveal-delay" as string]: `${(i % 3) * 80}ms` }}>
                      <ProductCard product={p} />
                    </li>
                  ))}
                </ul>
              )}
              {withoutImage.length > 0 && (
                <ul className="mt-6 grid gap-x-12 md:grid-cols-2" data-reveal>
                  {withoutImage.map((p) => (
                    <li key={p.id} className="border-b border-beige-300/60">
                      <ProductRow product={p} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
