import { getTranslations } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getBusinessInfo } from "@/lib/data/business";
import { renderLegal, type LegalDoc } from "@/content/legal";
import { PageHero } from "./PageHero";
import { Icon } from "@/components/ui/Icon";

const titleKey: Record<LegalDoc, string> = { privacy: "privacyTitle", cookies: "cookiesTitle", legal: "legalTitle" };

export async function LegalPage({ locale, doc }: { locale: Locale; doc: LegalDoc }) {
  const [t, tl, business] = await Promise.all([
    getTranslations({ locale, namespace: "Meta" }),
    getTranslations({ locale, namespace: "Legal" }),
    getBusinessInfo(),
  ]);
  const missing = !business.legal_name || !business.tax_id || !business.address_line || !business.email;

  return (
    <>
      <PageHero eyebrow="Café René" title={t(titleKey[doc])} compact />
      <section className="py-14 lg:py-20">
        <div className="container-site max-w-3xl">
          {missing && (
            <p role="note" className="mb-8 flex gap-3 rounded-xl border border-warning-600/30 bg-warning-600/10 p-4 text-sm text-warning-600">
              <Icon name="info" size={18} className="mt-0.5 shrink-0" />
              {tl("reviewNotice")}
            </p>
          )}
          <div className="prose-legal">
            {renderLegal(locale, doc, {
              b: business,
              pending: (field) => tl("pendingData", { field: tl(`fields.${field}`) }),
              privacyUrl: getPathname({ href: "/privacidad", locale }),
              cookiesUrl: getPathname({ href: "/cookies", locale }),
            })}
          </div>
        </div>
      </section>
    </>
  );
}
