"use client";

import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { localeNames, locales } from "@/i18n/routing";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";

export function LocaleSwitcher({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const t = useTranslations("Nav");
  const locale = useLocale();
  const pathname = usePathname();
  const params = useParams();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t("language")}: ${localeNames[locale as keyof typeof localeNames]}`}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-semibold uppercase tracking-[0.14em] transition-colors",
          tone === "dark" ? "text-olive-900 hover:bg-olive-800/5" : "text-cream-50 hover:bg-white/10",
        )}
      >
        <Icon name="globe" size={16} />
        {locale}
        <Icon name="chevronDown" size={12} className={cn("transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label={t("language")}
          className="absolute right-0 top-full z-50 mt-2 min-w-40 overflow-hidden rounded-2xl border border-beige-300 bg-cream-50 py-1.5 shadow-lift"
        >
          {locales.map((l) => (
            <li key={l} role="option" aria-selected={l === locale}>
              <Link
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                href={{ pathname, params } as any}
                locale={l}
                hrefLang={l}
                lang={l}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center justify-between gap-4 px-4 py-2 text-sm text-espresso-900 hover:bg-olive-800/5",
                  l === locale && "font-semibold text-olive-800",
                )}
              >
                {localeNames[l]}
                {l === locale && <Icon name="check" size={14} />}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
