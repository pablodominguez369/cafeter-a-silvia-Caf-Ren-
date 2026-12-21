import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonClass } from "@/components/ui/button-styles";
import { Logo } from "./Logo";
import { HeaderShell } from "./HeaderShell";
import { NavLinks } from "./NavLinks";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { MobileMenu } from "./MobileMenu";

export async function Header() {
  const t = await getTranslations("Nav");
  const tc = await getTranslations("Common");
  return (
    <HeaderShell>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-olive-900 focus:px-4 focus:py-2 focus:text-cream-50"
      >
        {t("skipToContent")}
      </a>
      <nav aria-label={t("mainNavigation")} className="container-site flex h-18 items-center justify-between gap-4 lg:h-22">
        <Link href="/" className="group flex items-center gap-3" aria-label={`Café René — ${t("home")}`}>
          <Logo variant="mark" alt={tc("logoAlt")} className="h-11 lg:h-13" priority />
          <span className="flex flex-col leading-none">
            <span className="display whitespace-nowrap text-[1.375rem] text-olive-950 sm:text-2xl lg:text-[1.75rem]">Café René</span>
            <span className="mt-1 hidden whitespace-nowrap text-[0.5625rem] font-semibold uppercase tracking-[0.24em] text-beige-600 sm:block xl:hidden 2xl:block">
              {tc("tagline")}
            </span>
          </span>
        </Link>
        <NavLinks />
        <div className="flex items-center gap-1 sm:gap-2">
          <div className="hidden xl:block">
            <LocaleSwitcher />
          </div>
          <Link href="/reservas" className={buttonClass("primary", "sm", "max-[419px]:hidden sm:h-11 sm:px-6 sm:text-sm")}>
            {t("bookTable")}
          </Link>
          <MobileMenu />
        </div>
      </nav>
    </HeaderShell>
  );
}
