import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { getGalleryImages } from "@/lib/data/gallery";
import { PageHero } from "@/components/site/PageHero";
import { GalleryBrowser } from "@/components/site/GalleryBrowser";

export async function generateMetadata({ params }: PageProps<"/[locale]/galeria">): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({ locale: locale as Locale, href: "/galeria", titleKey: "galleryTitle", descriptionKey: "galleryDescription" });
}

export default async function GalleryPage({ params }: PageProps<"/[locale]/galeria">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, images] = await Promise.all([getTranslations("Gallery"), getGalleryImages(locale)]);
  return (
    <>
      <PageHero eyebrow={t("eyebrow")} title={t("title")} intro={t("intro")} compact />
      <section className="py-14 lg:py-20">
        <div className="container-site">
          {images.length > 0 ? <GalleryBrowser images={images} /> : <p className="text-espresso-700">{t("empty")}</p>}
        </div>
      </section>
    </>
  );
}
