import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import type { Product } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const t = useTranslations();
  const locale = useLocale();
  const price = formatPrice(product.price_cents, locale);

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-beige-300/70 bg-white shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-lift",
        !product.is_available && "opacity-80",
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-cream-200">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover object-[50%_72%] transition-transform duration-[1.2s] ease-out group-hover:scale-105"
            priority={priority}
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span className="eyebrow text-beige-500">Café René</span>
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.is_demo && (
            <span className="rounded-full bg-warning-600 px-2.5 py-1 text-[0.6875rem] font-bold uppercase tracking-wider text-white" title={t("Common.demoNotice")}>
              {t("Common.demoBadge")}
            </span>
          )}
          {product.is_featured && (
            <span className="rounded-full bg-cream-50/95 px-2.5 py-1 text-[0.6875rem] font-semibold uppercase tracking-wider text-olive-800">
              {t("Menu.featured")}
            </span>
          )}
        </div>
        {!product.is_available && (
          <div className="absolute inset-x-0 bottom-0 bg-olive-950/80 px-3 py-2 text-center text-xs font-semibold uppercase tracking-wider text-cream-50">
            {t("Menu.unavailable")}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-4">
          <h3 className="display text-2xl leading-tight text-olive-950">{product.name}</h3>
          <p className="shrink-0 pt-1 font-semibold tabular-nums text-olive-800">
            {price ?? <span className="text-xs font-medium text-espresso-500">{t("Menu.pricePending")}</span>}
          </p>
        </div>
        {product.description && <p className="mt-2 text-sm leading-relaxed text-espresso-700">{product.description}</p>}
        {product.allergens.length > 0 && (
          <p className="mt-auto pt-4 text-xs text-espresso-500">
            <span className="font-semibold">{t("Menu.allergensTitle")}:</span>{" "}
            {product.allergens.map((a) => t(`Allergens.${a}`)).join(", ")}
          </p>
        )}
      </div>
    </article>
  );
}
