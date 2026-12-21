import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { getFaqs } from "@/lib/data/faqs";
import { PageHero } from "@/components/site/PageHero";
import { JsonLd } from "@/components/site/JsonLd";
import { buttonClass } from "@/components/ui/button-styles";
import { Icon } from "@/components/ui/Icon";

export async function generateMetadata({ params }: PageProps<"/[locale]/preguntas-frecuentes">): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({ locale: locale as Locale, href: "/preguntas-frecuentes", titleKey: "faqTitle", descriptionKey: "faqDescription" });
}

export default async function FaqPage({ params }: PageProps<"/[locale]/preguntas-frecuentes">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, faqs] = await Promise.all([getTranslations("Faq"), getFaqs(locale)]);
  const tNav = await getTranslations("Nav");

  const topics = Array.from(new Set(faqs.map((f) => f.topic)));

  return (
    <>
      <PageHero eyebrow={t("eyebrow")} title={t("title")} intro={t("intro")} compact />
      <section className="py-16 lg:py-24">
        <div className="container-site max-w-4xl">
          {faqs.length === 0 && <p className="text-espresso-700">{t("empty")}</p>}
          {topics.map((topic) => (
            <div key={topic} className="mb-14">
              <h2 className="eyebrow mb-4">{t(`topics.${topic}`)}</h2>
              <div className="divide-y divide-beige-300 border-y border-beige-300">
                {faqs
                  .filter((f) => f.topic === topic)
                  .map((f) => (
                    <details key={f.id} className="group py-1">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left [&::-webkit-details-marker]:hidden">
                        <span className="display text-2xl text-olive-950">{f.question}</span>
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-beige-300 text-olive-800 transition-transform duration-300 group-open:rotate-180">
                          <Icon name="chevronDown" size={16} />
                        </span>
                      </summary>
                      <p className="max-w-3xl whitespace-pre-line pb-6 leading-relaxed text-espresso-700">{f.answer}</p>
                    </details>
                  ))}
              </div>
            </div>
          ))}
          <div className="mt-6 flex flex-col items-start gap-4 rounded-[var(--radius-card)] bg-cream-100 p-8 sm:flex-row sm:items-center sm:justify-between">
            <p className="display text-3xl text-olive-950">{t("stillQuestions")}</p>
            <Link href="/contacto" className={buttonClass("primary", "md")}>
              {tNav("contact")}
            </Link>
          </div>
        </div>
      </section>
      {faqs.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({
              "@type": "Question",
              name: f.question,
              acceptedAnswer: { "@type": "Answer", text: f.answer },
            })),
          }}
        />
      )}
    </>
  );
}
