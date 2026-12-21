import { useLocale, useTranslations } from "next-intl";
import type { Product } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";

/** Compact price-list row for products without their own photo. */
export function ProductRow({ product }: { product: Product }) {
  const t = useTranslations();
  const locale = useLocale();
  const price = formatPrice(product.price_cents, locale);

  return (
    <article className={cn("py-4", !product.is_available && "opacity-60")}>
      <div className="flex items-baseline gap-3">
        <h3 className="font-serif text-xl leading-snug text-olive-950">{product.name}</h3>
        {product.is_demo && (
          <span className="rounded-full bg-warning-600 px-2 py-0.5 text-[0.625rem] font-bold uppercase tracking-wider text-white" title={t("Common.demoNotice")}>
            {t("Common.demoBadge")}
          </span>
        )}
        <span aria-hidden className="mb-1 min-w-6 flex-1 border-b border-dotted border-beige-400" />
        <p className="shrink-0 font-semibold tabular-nums text-olive-800">
          {price ?? <span className="text-xs font-medium text-espresso-500">{t("Menu.pricePending")}</span>}
        </p>
      </div>
      {product.description && <p className="mt-1 text-sm leading-relaxed text-espresso-700">{product.description}</p>}
      {!product.is_available && <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-espresso-500">{t("Menu.unavailable")}</p>}
      {product.allergens.length > 0 && (
        <p className="mt-1 text-xs text-espresso-500">
          <span className="font-semibold">{t("Menu.allergensTitle")}:</span> {product.allergens.map((a) => t(`Allergens.${a}`)).join(", ")}
        </p>
      )}
    </article>
  );
}
