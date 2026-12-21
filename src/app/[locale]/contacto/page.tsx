import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { getBusinessInfo, getOpeningHours } from "@/lib/data/business";
import { getSiteImages } from "@/lib/data/content";
import { directionsHref, fullAddress, mapEmbedSrc, telHref, whatsappHref } from "@/lib/contact";
import { PageHero } from "@/components/site/PageHero";
import { HoursList } from "@/components/site/HoursList";
import { MapEmbed } from "@/components/site/MapEmbed";
import { Icon, type IconName } from "@/components/ui/Icon";

export async function generateMetadata({ params }: PageProps<"/[locale]/contacto">): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({ locale: locale as Locale, href: "/contacto", titleKey: "contactTitle", descriptionKey: "contactDescription" });
}

export default async function ContactPage({ params }: PageProps<"/[locale]/contacto">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, business, hours, images] = await Promise.all([getTranslations(), getBusinessInfo(), getOpeningHours(), getSiteImages()]);
  const address = fullAddress(business);
  const directions = directionsHref(business);

  const channels: { icon: IconName; label: string; value: string | null; href: string | null; external?: boolean }[] = [
    { icon: "pin", label: t("Contact.address"), value: address, href: directions, external: true },
    { icon: "phone", label: t("Contact.phone"), value: business.phone, href: business.phone ? telHref(business.phone) : null },
    {
      icon: "whatsapp",
      label: t("Contact.whatsapp"),
      value: business.whatsapp,
      href: business.whatsapp ? whatsappHref(business.whatsapp) : null,
      external: true,
    },
    { icon: "mail", label: t("Contact.email"), value: business.email, href: business.email ? `mailto:${business.email}` : null },
    {
      icon: "instagram",
      label: t("Contact.instagram"),
      value: business.instagram_url ? business.instagram_url.replace(/^https:\/\/(www\.)?instagram\.com\//, "@").replace(/\/$/, "") : null,
      href: business.instagram_url,
      external: true,
    },
  ];

  const practical: { icon: IconName; title: string; body: string }[] = [
    { icon: "route", title: t("Contact.directions"), body: t("Contact.directionsBody") },
    { icon: "accessibility", title: t("Contact.accessibility"), body: t("Contact.accessibilityBody") },
    { icon: "car", title: t("Contact.parking"), body: t("Contact.parkingBody") },
  ];

  return (
    <>
      <PageHero
        eyebrow={t("Contact.eyebrow")}
        title={t("Contact.title")}
        intro={t("Contact.intro")}
        image={images["contact.hero"]}
        imageAlt={t("Common.providedPhoto")}
      />

      <section className="py-20 lg:py-28">
        <div className="container-site grid gap-12 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <ul className="divide-y divide-beige-300 rounded-[var(--radius-card)] border border-beige-300 bg-white">
              {channels.map((c) => (
                <li key={c.label} className="flex items-start gap-4 p-5">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-olive-50 text-olive-800">
                    <Icon name={c.icon} size={20} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-beige-600">{c.label}</p>
                    {c.value && c.href ? (
                      <a
                        href={c.href}
                        {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="mt-1 block break-words text-lg text-olive-950 hover:text-olive-600"
                      >
                        {c.value}
                      </a>
                    ) : c.value ? (
                      <p className="mt-1 text-lg text-olive-950">{c.value}</p>
                    ) : (
                      <p className="mt-1 text-sm text-espresso-500">{t("Common.pendingInfo")}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-8 rounded-[var(--radius-card)] bg-cream-100 p-6">
              <h2 className="display flex items-center gap-2 text-3xl text-olive-950">
                <Icon name="clock" className="text-gold-500" /> {t("Contact.hours")}
              </h2>
              <HoursList hours={hours} className="mt-4" />
            </div>
          </div>

          <div className="flex flex-col gap-8">
            <div className="min-h-96 flex-1">
              <MapEmbed src={mapEmbedSrc(business)} directions={directions} title={`${t("Contact.map")} · Café René`} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {practical.map((p) => (
                <div key={p.title} className="rounded-[var(--radius-card)] border border-beige-300 bg-white p-5">
                  <Icon name={p.icon} className="text-gold-500" />
                  <h2 className="mt-3 font-semibold text-olive-950">{p.title}</h2>
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-espresso-700">{p.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
