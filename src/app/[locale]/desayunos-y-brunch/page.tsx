import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { getSiteImages } from "@/lib/data/content";
import { PageHero } from "@/components/site/PageHero";
import { buttonClass } from "@/components/ui/button-styles";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";

export async function generateMetadata({ params }: PageProps<"/[locale]/desayunos-y-brunch">): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale: locale as Locale,
    href: "/desayunos-y-brunch",
    titleKey: "breakfastTitle",
    descriptionKey: "breakfastDescription",
    image: "/images/cafe/matcha-latte.jpg",
  });
}

export default async function BreakfastPage({ params }: PageProps<"/[locale]/desayunos-y-brunch">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, images] = await Promise.all([getTranslations(), getSiteImages()]);

  const blocks = [
    { key: "combos", img: images["breakfast.combos"] },
    { key: "custom", img: images["breakfast.custom"] },
    { key: "toasts", img: images["breakfast.toasts"] },
    { key: "savory", img: images["breakfast.savory"] },
    { key: "patisserie", img: images["breakfast.patisserie"] },
  ] as const;

  return (
    <>
      <PageHero
        eyebrow={t("Breakfast.eyebrow")}
        title={t("Breakfast.title")}
        intro={t("Breakfast.intro")}
        image={images["breakfast.hero"]}
        imageAlt={t("Common.providedPhoto")}
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/carta" className={buttonClass("light", "lg")}>
            {t("Common.viewMenu")}
          </Link>
          <Link href="/reservas" className={buttonClass("gold", "lg")}>
            <Icon name="calendar" size={18} /> {t("Common.bookTable")}
          </Link>
        </div>
      </PageHero>

      <section className="py-24 lg:py-32">
        <div className="container-site">
          {/* Editorial asymmetric layout */}
          <div className="grid gap-x-10 gap-y-20 lg:grid-cols-12">
            {blocks.map((b, i) => {
              const wide = i === 0 || i === 4;
              return (
                <article
                  key={b.key}
                  className={cn(
                    "group",
                    wide ? "lg:col-span-12 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10" : "lg:col-span-6",
                    i === 2 && "lg:mt-24",
                    i === 3 && "lg:-mt-0",
                  )}
                >
                  <div
                    data-reveal="image"
                    className={cn(
                      "relative overflow-hidden rounded-[var(--radius-card)] shadow-lift",
                      wide ? "aspect-[16/11] lg:col-span-7" : "aspect-[4/5]",
                      i === 4 && "lg:order-2",
                    )}
                  >
                    <Image
                      src={b.img}
                      alt={t("Common.providedPhoto")}
                      fill
                      sizes={wide ? "(min-width: 1024px) 58vw, 92vw" : "(min-width: 1024px) 46vw, 92vw"}
                      className="object-cover transition-transform duration-[1.4s] ease-out group-hover:scale-[1.03]"
                    />
                    <span className="absolute left-5 top-5 rounded-full bg-cream-50/90 px-3 py-1 font-serif text-lg text-olive-900">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <div className={cn("mt-7", wide && "lg:col-span-5 lg:mt-0", i === 4 && "lg:order-1")} data-reveal="stagger">
                    <h2 className="display text-4xl text-olive-950 sm:text-5xl">{t(`Breakfast.${b.key}.title`)}</h2>
                    <p className="mt-4 max-w-md text-lg leading-relaxed text-espresso-700">{t(`Breakfast.${b.key}.body`)}</p>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="mt-16 text-xs text-espresso-500">{t("Breakfast.photoNote")}</p>
        </div>
      </section>

      <section className="bg-olive-900 py-20 text-cream-50">
        <div className="container-site flex flex-col items-start justify-between gap-8 md:flex-row md:items-center" data-reveal>
          <div>
            <p className="eyebrow text-gold-300">Café René</p>
            <h2 className="display mt-2 text-4xl sm:text-5xl">{t("Breakfast.ctaTitle")}</h2>
            <p className="mt-3 max-w-lg text-cream-100/80">{t("Breakfast.ctaBody")}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/carta" className={buttonClass("light", "lg")}>
              {t("Common.viewMenu")}
            </Link>
            <Link href="/reservas" className={buttonClass("gold", "lg")}>
              {t("Common.bookTable")}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
