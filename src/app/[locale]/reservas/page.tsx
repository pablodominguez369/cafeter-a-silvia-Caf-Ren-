import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { getPublicBookingInfo } from "@/lib/data/booking-info";
import { getBusinessInfo, getOpeningHours } from "@/lib/data/business";
import { getSiteImages } from "@/lib/data/content";
import { todayInMadrid } from "@/lib/format";
import { PageHero } from "@/components/site/PageHero";
import { ContactActions } from "@/components/site/ContactActions";
import { HoursList } from "@/components/site/HoursList";
import { BookingForm } from "@/components/booking/BookingForm";

export async function generateMetadata({ params }: PageProps<"/[locale]/reservas">): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale: locale as Locale,
    href: "/reservas",
    titleKey: "reservationsTitle",
    descriptionKey: "reservationsDescription",
  });
}

export default async function ReservationsPage({ params }: PageProps<"/[locale]/reservas">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, info, business, hours, images] = await Promise.all([
    getTranslations("Reservations"),
    getPublicBookingInfo(),
    getBusinessInfo(),
    getOpeningHours(),
    getSiteImages(),
  ]);

  return (
    <>
      <PageHero eyebrow={t("eyebrow")} title={t("title")} intro={t("intro")} compact />

      <section className="container-site grid gap-10 py-14 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14 lg:py-20">
        <div>
          {info.is_enabled ? (
            <BookingForm info={info} today={todayInMadrid()} />
          ) : (
            <div className="paper rounded-2xl border border-beige-300/60 p-8 sm:p-10">
              <h2 className="font-serif text-3xl text-olive-900">{t("disabledTitle")}</h2>
              <p className="mt-3 max-w-prose text-espresso-700">{t("disabledBody")}</p>
              <ContactActions business={business} className="mt-6" />
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <div className="relative hidden aspect-[4/5] overflow-hidden rounded-2xl lg:block">
            <Image src={images["reservations.aside"]} alt="" fill sizes="22rem" className="object-cover" />
          </div>
          {hours.length > 0 && (
            <div className="rounded-2xl border border-beige-300/60 bg-cream-50 p-6">
              <HoursList hours={hours} />
            </div>
          )}
          {info.is_enabled && (
            <div className="rounded-2xl border border-beige-300/60 bg-cream-50 p-6 text-sm text-espresso-700">
              <p className="font-medium text-olive-900">{t("contactAlternative")}</p>
              {info.max_party_size && <p className="mt-1">{t("groupsNote")}</p>}
              <ContactActions business={business} className="mt-4" />
            </div>
          )}
        </aside>
      </section>
    </>
  );
}
