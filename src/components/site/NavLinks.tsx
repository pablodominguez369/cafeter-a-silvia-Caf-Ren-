"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { mainNav } from "./nav-items";
import { cn } from "@/lib/cn";

export function NavLinks() {
  const t = useTranslations("Nav");
  const pathname = usePathname();
  return (
    <ul className="hidden items-center gap-0.5 xl:flex">
      {mainNav.map((item) => {
        const active = pathname === item.href;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative whitespace-nowrap rounded-full px-3 py-2 text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-olive-900 transition-colors hover:text-olive-600",
                "after:absolute after:inset-x-3 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-gold-500 after:transition-transform after:duration-500 hover:after:scale-x-100",
                active && "after:scale-x-100",
              )}
            >
              {t(item.key)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
