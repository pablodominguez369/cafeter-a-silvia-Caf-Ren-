"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { Icon } from "@/components/ui/Icon";
import { buttonClass } from "@/components/ui/button-styles";
import { mainNav } from "./nav-items";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { cn } from "@/lib/cn";

export function MobileMenu() {
  const t = useTranslations("Nav");
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close the menu after navigating (state adjusted during render, no effect needed).
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="xl:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={t("openMenu")}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-olive-900 hover:bg-olive-800/5"
      >
        <Icon name="menu" size={24} />
      </button>

      <div
        id="mobile-menu"
        className={cn(
          "fixed inset-0 z-[60] flex flex-col bg-olive-950 text-cream-50 transition-[opacity,visibility] duration-500",
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
        aria-hidden={!open}
      >
        <div className="flex items-center justify-between px-5 py-4">
          <LocaleSwitcher tone="light" />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t("closeMenu")}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10"
            tabIndex={open ? 0 : -1}
          >
            <Icon name="close" size={24} />
          </button>
        </div>
        <nav aria-label={t("mainNavigation")} className="flex flex-1 flex-col justify-center px-8">
          <ul className="space-y-2">
            {[{ href: "/" as const, key: "home" }, ...mainNav].map((item, i) => (
              <li
                key={item.href}
                className={cn("transition-all duration-700", open ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0")}
                style={{ transitionDelay: open ? `${120 + i * 60}ms` : "0ms" }}
              >
                <Link
                  href={item.href}
                  tabIndex={open ? 0 : -1}
                  className={cn(
                    "display block py-1.5 text-4xl transition-colors hover:text-gold-300",
                    pathname === item.href && "text-gold-300",
                  )}
                >
                  {t(item.key)}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/reservas"
            tabIndex={open ? 0 : -1}
            className={buttonClass("gold", "lg", "mt-10 self-start")}
          >
            {t("bookTable")}
          </Link>
        </nav>
        <p className="eyebrow px-8 pb-10 text-gold-300/70">Café René</p>
      </div>
    </div>
  );
}
