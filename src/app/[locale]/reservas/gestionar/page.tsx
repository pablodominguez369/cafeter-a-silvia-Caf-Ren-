import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getReservationByToken } from "@/lib/booking/lookup";
import { getPublicBookingInfo } from "@/lib/data/booking-info";
import { getBusinessInfo } from "@/lib/data/business";
import { todayInMadrid } from "@/lib/format";
import { PageHero } from "@/components/site/PageHero";
import { ContactActions } from "@/components/site/ContactActions";
import { ManageReservation } from "@/components/booking/ManageReservation";

// Personal page reached through a secret link: never cached, never indexed.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/reservas/gestionar">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Meta" });
  return {
    title: t("manageTitle"),
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function ManageReservationPage({ params, searchParams }: PageProps<"/[locale]/reservas/gestionar">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : undefined;

  const [t, tErr, lookup, info, business] = await Promise.all([
    getTranslations("Manage"),
    getTranslations("Reservations.errors"),
    getReservationByToken(token),
    getPublicBookingInfo(),
    getBusinessInfo(),
  ]);

  return (
    <>
      <PageHero eyebrow={t("details")} title={t("title")} intro={t("intro")} compact />
      <section className="container-site max-w-3xl py-14 lg:py-20">
        {lookup.ok && token ? (
          <ManageReservation
            token={token}
            initial={lookup.reservation}
            canChange={lookup.canChange}
            info={info}
            today={todayInMadrid()}
          />
        ) : (
          <div className="paper rounded-2xl border border-beige-300/60 p-8">
            <p className="text-espresso-700">{token ? tErr(lookup.ok ? "generic" : lookup.error) : t("missingToken")}</p>
            <ContactActions business={business} className="mt-6" />
          </div>
        )}
      </section>
    </>
  );
}
