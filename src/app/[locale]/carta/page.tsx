import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { buildPageMetadata, localizedUrl } from "@/lib/seo/metadata";
import { getCategories, getProducts } from "@/lib/data/menu";
import { PageHero } from "@/components/site/PageHero";
import { MenuBrowser } from "@/components/site/MenuBrowser";
import { buttonClass } from "@/components/ui/button-styles";
import { Icon } from "@/components/ui/Icon";
import { JsonLd } from "@/components/site/JsonLd";

export async function generateMetadata({ params }: PageProps<"/[locale]/carta">): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({ locale: locale as Locale, href: "/carta", titleKey: "menuTitle", descriptionKey: "menuDescription" });
}

export default async function MenuPage({ params }: PageProps<"/[locale]/carta">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, categories, products] = await Promise.all([getTranslations(), getCategories(locale), getProducts(locale)]);
  const realProducts = products.filter((p) => !p.is_demo);
  const hasDemo = products.some((p) => p.is_demo);

  // schema.org Menu (only real, non-demo products with a confirmed price)
  const menuJsonLd =
    realProducts.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "Menu",
          name: t("Menu.title"),
          url: localizedUrl("/carta", locale as Locale),
          inLanguage: locale,
          hasMenuSection: categories
            .map((c) => ({
              "@type": "MenuSection",
              name: c.name,
              hasMenuItem: realProducts
                .filter((p) => p.category_id === c.id)
                .map((p) => ({
                  "@type": "MenuItem",
                  name: p.name,
                  ...(p.description ? { description: p.description } : {}),
                  ...(p.price_cents !== null
                    ? { offers: { "@type": "Offer", price: (p.price_cents / 100).toFixed(2), priceCurrency: "EUR" } }
                    : {}),
                })),
            }))
            .filter((s) => s.hasMenuItem.length > 0),
        }
      : null;

  return (
    <>
      <PageHero eyebrow={t("Menu.eyebrow")} title={t("Menu.title")} intro={t("Menu.intro")} compact />
      <section className="pb-24 pt-4 lg:pb-32">
        <div className="container-site">
          {hasDemo && (
            <p className="mt-6 flex items-center gap-2 rounded-xl border border-warning-600/30 bg-warning-600/10 px-4 py-3 text-sm text-warning-600" role="note">
              <Icon name="info" size={18} /> {t("Common.demoNotice")}
            </p>
          )}
          {products.length > 0 ? (
            <MenuBrowser categories={categories} products={products} />
          ) : (
            <div className="mt-10 grid items-center gap-10 overflow-hidden rounded-[2rem] bg-cream-100 lg:grid-cols-2">
              <div className="relative aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[28rem]">
                <Image src="/images/cafe/latte-art-vitrina.jpg" alt={t("Common.providedPhoto")} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
              </div>
              <div className="p-8 lg:p-12">
                <p className="eyebrow">{t("Common.comingSoon")}</p>
                <p className="display mt-3 text-3xl text-olive-950 sm:text-4xl">{t("Menu.empty")}</p>
                <ul className="mt-6 flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <li key={c.id} className="rounded-full border border-beige-300 bg-white px-3 py-1.5 text-sm text-olive-900">
                      {c.name}
                    </li>
                  ))}
                </ul>
                <Link href="/reservas" className={buttonClass("primary", "md", "mt-8")}>
                  {t("Common.bookTable")}
                </Link>
              </div>
            </div>
          )}

          <aside className="mt-16 grid gap-4 rounded-[var(--radius-card)] border border-beige-300 bg-white p-6 text-sm text-espresso-700 sm:grid-cols-[auto_1fr] sm:items-center">
            <Icon name="info" size={22} className="text-gold-500" />
            <div>
              <p>{t("Menu.allergensNotice")}</p>
              <p className="mt-1 text-espresso-500">{t("Menu.vatNotice")}</p>
            </div>
          </aside>
        </div>
      </section>
      {menuJsonLd && <JsonLd data={menuJsonLd} />}
    </>
  );
}
