import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getBusinessInfo, getOpeningHours } from "@/lib/data/business";
import { directionsHref, fullAddress, telHref, whatsappHref } from "@/lib/contact";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "./Logo";
import { HoursList } from "./HoursList";
import { CookieSettingsButton } from "./CookieSettingsButton";
import { mainNav } from "./nav-items";

export async function Footer() {
  const [t, business, hours] = await Promise.all([getTranslations(), getBusinessInfo(), getOpeningHours()]);
  const address = fullAddress(business);
  const directions = directionsHref(business);
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden bg-olive-950 text-cream-100">
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gold-500/10 blur-3xl" />
      <div className="container-site relative grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr] lg:py-20">
        <div>
          <div className="inline-block rounded-2xl bg-cream-50 p-4">
            <Logo variant="full" alt={t("Common.logoAlt")} className="h-24" />
          </div>
          <p className="mt-6 max-w-xs text-sm leading-relaxed text-cream-100/75">{t("Footer.about")}</p>
          <div className="mt-6 flex gap-2">
            {business.instagram_url && (
              <a
                href={business.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t("Common.instagram")}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-cream-50/20 transition-colors hover:border-gold-300 hover:text-gold-300"
              >
                <Icon name="instagram" size={18} />
              </a>
            )}
            {business.whatsapp && (
              <a
                href={whatsappHref(business.whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t("Common.whatsapp")}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-cream-50/20 transition-colors hover:border-gold-300 hover:text-gold-300"
              >
                <Icon name="whatsapp" size={18} />
              </a>
            )}
          </div>
        </div>

        <div>
          <h2 className="eyebrow text-gold-300">{t("Footer.visit")}</h2>
          <ul className="mt-4 space-y-3 text-sm text-cream-100/85">
            <li className="flex gap-3">
              <Icon name="pin" size={18} className="mt-0.5 shrink-0 text-gold-300" />
              <span>{address ?? `${business.city} · ${t("Common.pendingInfo")}`}</span>
            </li>
            {business.phone && (
              <li className="flex gap-3">
                <Icon name="phone" size={18} className="mt-0.5 shrink-0 text-gold-300" />
                <a href={telHref(business.phone)} className="hover:text-gold-300">
                  {business.phone}
                </a>
              </li>
            )}
            {business.email && (
              <li className="flex gap-3">
                <Icon name="mail" size={18} className="mt-0.5 shrink-0 text-gold-300" />
                <a href={`mailto:${business.email}`} className="break-all hover:text-gold-300">
                  {business.email}
                </a>
              </li>
            )}
            {directions && (
              <li>
                <a href={directions} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-gold-300 hover:underline">
                  {t("Common.directions")} <Icon name="arrowRight" size={14} />
                </a>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h2 className="eyebrow text-gold-300">{t("Footer.hours")}</h2>
          <HoursList hours={hours} tone="light" className="mt-4 max-w-60" />
        </div>

        <div>
          <h2 className="eyebrow text-gold-300">{t("Footer.explore")}</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-cream-100/85 hover:text-gold-300">
                  {t(`Nav.${item.key}`)}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/reservas" className="text-cream-100/85 hover:text-gold-300">
                {t("Nav.reservations")}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-cream-50/10">
        <div className="container-site flex flex-col gap-4 py-6 text-xs text-cream-100/60 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {business.legal_name ?? business.name}. {t("Footer.rights")}
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            <li>
              <Link href="/aviso-legal" className="hover:text-gold-300">{t("Nav.legal")}</Link>
            </li>
            <li>
              <Link href="/privacidad" className="hover:text-gold-300">{t("Nav.privacy")}</Link>
            </li>
            <li>
              <Link href="/cookies" className="hover:text-gold-300">{t("Nav.cookies")}</Link>
            </li>
            <li>
              <CookieSettingsButton label={t("Footer.cookieSettings")} className="hover:text-gold-300" />
            </li>
            <li>
              {/* Full page load on purpose: /admin is outside the localized app and, in preview mode, redirects to a static demo. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/admin" rel="nofollow" className="hover:text-gold-300">{t("Footer.admin")}</a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
