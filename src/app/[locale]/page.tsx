import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { getFeaturedProducts } from "@/lib/data/menu";
import { getActivePromotions } from "@/lib/data/promotions";
import { getGalleryImages } from "@/lib/data/gallery";
import { getPublishedReviews } from "@/lib/data/reviews";
import { getBusinessInfo, getOpeningHours } from "@/lib/data/business";
import { getSiteImages } from "@/lib/data/content";
import { directionsHref, fullAddress, mapEmbedSrc } from "@/lib/contact";
import { formatDate } from "@/lib/format";
import { buttonClass } from "@/components/ui/button-styles";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Icon } from "@/components/ui/Icon";
import { ProductCard } from "@/components/site/ProductCard";
import { VideoLoop } from "@/components/site/VideoLoop";
import { MapEmbed } from "@/components/site/MapEmbed";
import { HoursList } from "@/components/site/HoursList";
import { ContactActions } from "@/components/site/ContactActions";
import { Logo } from "@/components/site/Logo";
import { Steam } from "@/components/site/Steam";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({ locale: locale as Locale, href: "/", titleKey: "homeTitle", descriptionKey: "homeDescription" });
}

/** Fairy-light sparkles over the hero photo: [left %, top %, delay s]. */
const HERO_TWINKLES: [number, number, number][] = [
  [8, 57, 0], [17, 59, 1.1], [27, 56, 0.4], [37, 58, 1.8], [47, 57, 0.9],
  [57, 58, 2.3], [66, 56, 0.2], [75, 58, 1.5], [85, 57, 0.7], [92, 60, 2.0],
  [6, 66, 1.3], [94, 67, 0.5],
];

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, featured, promotions, gallery, reviews, business, hours, images] = await Promise.all([
    getTranslations(),
    getFeaturedProducts(locale, 6),
    getActivePromotions(locale),
    getGalleryImages(locale),
    getPublishedReviews(),
    getBusinessInfo(),
    getOpeningHours(),
    getSiteImages(),
  ]);

  const promotion = promotions.find((p) => p.is_featured) ?? promotions[0];
  const address = fullAddress(business);
  const galleryPreview = gallery.slice(0, 5);

  return (
    <>
      {/* ------------------------------------------------------------------ HERO */}
      <section className="paper relative overflow-hidden">
        <div className="container-site grid items-center gap-10 pb-16 pt-6 lg:min-h-[calc(100dvh-5.5rem)] lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pb-20 lg:pt-4">
          <div className="relative z-10 order-2 lg:order-1">
            <p className="eyebrow animate-fade-up text-3xl">{t("Home.hero.eyebrow")}</p>
            <h1 className="display mt-4 animate-fade-up text-[2.9rem] text-olive-950 [animation-delay:120ms] sm:text-6xl lg:text-[5.25rem]">
              {t("Home.hero.title")}
            </h1>
            <p className="mt-6 max-w-lg animate-fade-up text-lg leading-relaxed text-espresso-700 [animation-delay:240ms]">
              {t("Home.hero.subtitle")}
            </p>
            <div className="mt-9 flex animate-fade-up flex-wrap gap-3 [animation-delay:360ms]">
              <Link href="/carta" className={buttonClass("primary", "lg")}>
                {t("Common.viewMenu")}
              </Link>
              <Link href="/reservas" className={buttonClass("secondary", "lg")}>
                <Icon name="calendar" size={18} />
                {t("Common.bookTable")}
              </Link>
            </div>
            <div className="mt-12 hidden items-center gap-4 text-xs font-semibold uppercase tracking-[0.3em] text-beige-600 lg:flex">
              <span className="h-px w-12 bg-beige-400" />
              {t("Common.tagline")}
            </div>
          </div>

          <div className="relative order-1 lg:order-2">
            <div className="relative mx-auto aspect-[4/5] w-full max-w-[34rem] overflow-hidden rounded-t-[999px] rounded-b-[1.5rem] shadow-lift">
              <Image
                src={images["home.hero"]}
                alt={t("Common.providedPhoto")}
                fill
                priority
                sizes="(min-width: 1024px) 34rem, 92vw"
                className="animate-slow-zoom object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-olive-950/35 via-transparent to-transparent" />
              <div aria-hidden className="pointer-events-none absolute inset-0">
                {HERO_TWINKLES.map(([x, y, delay], i) => (
                  <span
                    key={i}
                    className="twinkle"
                    style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${delay}s` }}
                  />
                ))}
              </div>
            </div>
            <div className="absolute -bottom-6 left-0 hidden w-44 animate-float overflow-hidden rounded-2xl border-4 border-cream-50 shadow-lift [animation-delay:-2s] sm:block lg:-left-10 lg:w-52">
              <Image
                src={images["home.intro"]}
                alt={t("Common.providedPhoto")}
                width={416}
                height={305}
                sizes="13rem"
                className="aspect-[4/3] object-cover"
              />
            </div>
            <div className="absolute -right-2 top-10 hidden animate-float md:block lg:-right-6">
              <div className="relative rotate-6 rounded-full bg-olive-900 px-5 py-4 text-center text-cream-50 shadow-lift">
                <Steam className="absolute -top-9 left-1/2 h-9 w-10 -translate-x-1/2 text-gold-400/80" />
                <span className="eyebrow block text-2xl text-gold-300">Café René</span>
                <span className="text-[0.625rem] font-semibold uppercase tracking-[0.3em]">Burgos</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------- MARQUEE */}
      <div aria-hidden className="marquee overflow-hidden border-y border-gold-400/25 bg-olive-950 py-4 text-cream-50">
        <div className="marquee-track flex w-max items-center">
          {Array.from({ length: 2 }, (_, copy) => (
            <div key={copy} className="flex shrink-0 items-center">
              {Array.from({ length: 4 }, (_, i) => (
                <span key={i} className="flex items-center gap-8 pr-8">
                  <span className="eyebrow text-3xl text-gold-300">Café René</span>
                  <span className="text-gold-400">✦</span>
                  <span className="text-xs font-semibold uppercase tracking-[0.3em]">{t("Common.tagline")}</span>
                  <span className="text-gold-400">✦</span>
                  <span className="text-xs font-semibold uppercase tracking-[0.3em]">Burgos</span>
                  <span className="text-gold-400">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ----------------------------------------------------------------- INTRO */}
      <section className="bg-cream-100 py-24 lg:py-32">
        <div className="container-site text-center" data-reveal="stagger">
          <Logo variant="mark" alt="" className="mx-auto h-16 opacity-90" />
          <p className="eyebrow mt-6">{t("Home.intro.eyebrow")}</p>
          <h2 className="display mx-auto mt-3 max-w-3xl text-4xl text-olive-950 sm:text-5xl lg:text-6xl">{t("Home.intro.title")}</h2>
          <p className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-espresso-700">{t("Home.intro.body")}</p>
          <p className="eyebrow mt-8 text-4xl text-olive-700">{t("Home.intro.signature")}</p>
        </div>
      </section>

      {/* -------------------------------------------------------------- FEATURED */}
      <section className="py-24 lg:py-32">
        <div className="container-site">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading eyebrow={t("Home.featured.eyebrow")} title={t("Home.featured.title")} />
            <Link href="/carta" className={buttonClass("ghost", "md", "self-start md:self-auto")} data-reveal>
              {t("Home.featured.cta")} <Icon name="arrowRight" size={16} />
            </Link>
          </div>
          {featured.length > 0 ? (
            <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((p, i) => (
                <li key={p.id} data-reveal style={{ ["--reveal-delay" as string]: `${i * 80}ms` }}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-reveal>
              {[images["home.patisserie"], "/images/cafe/latte-art-vitrina.jpg", "/images/cafe/tarta-chocolate.jpg"].map((src) => (
                <div key={src} className="relative aspect-[3/4] overflow-hidden rounded-[var(--radius-card)]">
                  <Image src={src} alt={t("Common.providedPhoto")} fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                </div>
              ))}
              <div className="flex aspect-[3/4] flex-col justify-end rounded-[var(--radius-card)] bg-olive-900 p-7 text-cream-50 max-sm:aspect-auto">
                <p className="eyebrow text-gold-300">{t("Home.featured.eyebrow")}</p>
                <p className="display mt-3 text-3xl">{t("Home.featured.empty")}</p>
                <Link href="/carta" className={buttonClass("light", "md", "mt-6 self-start")}>
                  {t("Common.viewMenu")}
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------- BREAKFAST & BRUNCH */}
      <section className="bg-cream-100 py-24 lg:py-32">
        <div className="container-site space-y-24 lg:space-y-32">
          {(
            [
              { key: "breakfast", img: images["home.breakfast"], reverse: false, href: "/desayunos-y-brunch" },
              { key: "savory", img: images["home.savory"], reverse: true, href: "/carta" },
            ] as const
          ).map((block) => (
            <article key={block.key} className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
              <div className={block.reverse ? "lg:order-2" : ""} data-reveal="image">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] shadow-lift">
                  <Image src={block.img} alt={t("Common.providedPhoto")} fill sizes="(min-width: 1024px) 40vw, 92vw" className="object-cover" />
                </div>
              </div>
              <div className={block.reverse ? "lg:order-1" : ""} data-reveal="stagger">
                <p className="eyebrow">{t(`Home.${block.key}.eyebrow`)}</p>
                <h2 className="display mt-3 text-5xl text-olive-950 lg:text-7xl">{t(`Home.${block.key}.title`)}</h2>
                <p className="mt-6 max-w-md text-lg leading-relaxed text-espresso-700">{t(`Home.${block.key}.body`)}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href={block.href} className={buttonClass("primary", "md")}>
                    {t(`Home.${block.key}.cta`)}
                  </Link>
                  <Link href="/reservas" className={buttonClass("ghost", "md")}>
                    {t("Common.bookTable")} <Icon name="arrowRight" size={16} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------- PATISSERIE / VIDEO */}
      <section className="relative overflow-hidden bg-olive-900 py-24 text-cream-50 lg:py-32">
        <div aria-hidden className="pointer-events-none absolute -left-32 top-1/3 h-96 w-96 rounded-full bg-gold-500/10 blur-3xl" />
        <div className="container-site relative grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <SectionHeading
            tone="light"
            eyebrow={t("Home.patisserie.eyebrow")}
            title={t("Home.patisserie.title")}
            intro={t("Home.patisserie.body")}
          />
          <div className="grid grid-cols-2 gap-4 sm:gap-6" data-reveal="right">
            <VideoLoop
              src="/media/vitrina-2.mp4"
              poster="/media/vitrina-2-poster.jpg"
              label={t("Home.patisserie.videoLabel")}
              playLabel="Play"
              pauseLabel="Pause"
              className="aspect-[9/16] rounded-[var(--radius-card)] shadow-lift"
            />
            <div className="flex flex-col gap-4 pt-12 sm:gap-6">
              <VideoLoop
                src="/media/vitrina-1.mp4"
                poster="/media/vitrina-1-poster.jpg"
                label={t("Home.patisserie.videoLabel")}
                playLabel="Play"
                pauseLabel="Pause"
                className="aspect-square rounded-[var(--radius-card)] shadow-lift"
              />
              <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)]">
                <Image src="/images/cafe/pasteles-surtidos.jpg" alt={t("Common.providedPhoto")} fill sizes="(min-width: 1024px) 25vw, 45vw" className="object-cover" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ PROMOTION */}
      {promotion && (
        <section className="py-24 lg:py-28">
          <div className="container-site">
            <article className="grid overflow-hidden rounded-[2rem] bg-beige-300/50 lg:grid-cols-2" data-reveal="zoom">
              {promotion.image_url && (
                <div className="relative min-h-72">
                  <Image src={promotion.image_url} alt={promotion.title} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
                </div>
              )}
              <div className="flex flex-col justify-center p-8 sm:p-12 lg:p-16">
                <p className="eyebrow">{t("Home.promotion.eyebrow")}</p>
                <h2 className="display mt-3 text-4xl text-olive-950 sm:text-5xl">{promotion.title}</h2>
                {promotion.description && (
                  <p className="mt-5 whitespace-pre-line text-lg leading-relaxed text-espresso-700">{promotion.description}</p>
                )}
                {promotion.ends_on && (
                  <p className="mt-5 text-sm font-semibold text-olive-700">
                    {t("Home.promotion.validUntil", { date: formatDate(promotion.ends_on, locale, { dateStyle: "long" }) })}
                  </p>
                )}
                <Link href="/reservas" className={buttonClass("primary", "md", "mt-8 self-start")}>
                  {t("Common.bookTable")}
                </Link>
              </div>
            </article>
          </div>
        </section>
      )}

      {/* -------------------------------------------------------------- GALLERY */}
      {galleryPreview.length > 0 && (
        <section className={promotion ? "pb-24 lg:pb-32" : "py-24 lg:py-32"}>
          <div className="container-site">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <SectionHeading eyebrow={t("Home.gallery.eyebrow")} title={t("Home.gallery.title")} />
              <Link href="/galeria" className={buttonClass("ghost", "md", "self-start md:self-auto")}>
                {t("Home.gallery.cta")} <Icon name="arrowRight" size={16} />
              </Link>
            </div>
            <div className="mt-12 grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[14rem] sm:gap-4 lg:grid-cols-4">
              {galleryPreview.map((img, i) => (
                <Link
                  key={img.id}
                  href="/galeria"
                  className={
                    "group relative overflow-hidden rounded-2xl " +
                    (i === 0 ? "col-span-2 row-span-2" : "")
                  }
                  data-reveal="zoom"
                  style={{ ["--reveal-delay" as string]: `${i * 70}ms` }}
                >
                  <Image
                    src={img.url}
                    alt={img.alt}
                    fill
                    sizes={i === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
                    className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
                  />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* -------------------------------------------------------------- REVIEWS */}
      <section className="bg-cream-100 py-24 lg:py-32">
        <div className="container-site">
          <SectionHeading align="center" eyebrow={t("Home.reviews.eyebrow")} title={t("Home.reviews.title")} />
          {reviews.length > 0 ? (
            <ul className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {reviews.slice(0, 6).map((r, i) => (
                <li
                  key={r.id}
                  className="flex flex-col rounded-[var(--radius-card)] bg-white p-7 shadow-soft"
                  data-reveal
                  style={{ ["--reveal-delay" as string]: `${(i % 3) * 90}ms` }}
                >
                  <div className="flex gap-0.5 text-gold-500" aria-label={`${r.rating}/5`}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <Icon key={i} name="star" size={16} className={i < r.rating ? "" : "opacity-25"} />
                    ))}
                  </div>
                  <blockquote className="mt-4 flex-1 font-serif text-xl leading-snug text-espresso-900">“{r.body}”</blockquote>
                  <footer className="mt-5 flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold text-olive-900">{r.author_name}</span>
                    <a href={r.source_url} target="_blank" rel="noopener noreferrer" className="text-xs text-espresso-500 underline underline-offset-2">
                      {t("Home.reviews.readOn", { source: r.source === "google" ? "Google" : r.source === "tripadvisor" ? "Tripadvisor" : "web" })}
                    </a>
                  </footer>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mx-auto mt-6 max-w-lg text-center text-espresso-700" data-reveal>
              {t("Home.reviews.empty")}
            </p>
          )}
          {business.google_review_url && (
            <div className="mt-10 text-center">
              <a href={business.google_review_url} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "md")}>
                <Icon name="star" size={16} /> {t("Home.reviews.leaveReview")}
              </a>
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------ INSTAGRAM */}
      <section className="py-24 lg:py-32">
        <div className="container-site grid items-center gap-12 lg:grid-cols-2">
          <div data-reveal="stagger">
            <p className="eyebrow">{t("Home.instagram.eyebrow")}</p>
            <h2 className="display mt-3 text-4xl text-olive-950 sm:text-5xl">{t("Home.instagram.title")}</h2>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-espresso-700">{t("Home.instagram.body")}</p>
            {business.instagram_url ? (
              <a href={business.instagram_url} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "md", "mt-8")}>
                <Icon name="instagram" size={18} />
                {t("Home.instagram.cta")}
              </a>
            ) : (
              <p className="mt-8 inline-flex items-center gap-2 rounded-full bg-cream-100 px-4 py-2 text-sm text-espresso-700">
                <Icon name="instagram" size={16} /> {t("Home.instagram.pending")}
              </p>
            )}
          </div>
          <div className="grid grid-cols-3 gap-3" data-reveal>
            {["/images/cafe/matcha-frutos-rojos.jpg", "/images/cafe/latte-art-vitrina.jpg", "/images/cafe/cafe-helado.jpg"].map((src, i) => (
              <div
                key={src}
                className={"parallax relative aspect-[3/4] overflow-hidden rounded-2xl " + (i === 1 ? "translate-y-8" : "")}
                style={{ ["--parallax" as string]: ["12px", "-18px", "24px"][i] }}
              >
                <Image src={src} alt={t("Common.providedPhoto")} fill sizes="(min-width: 1024px) 16vw, 30vw" className="object-cover" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- LOCATION */}
      <section className="bg-cream-100 py-24 lg:py-32">
        <div className="container-site grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
          <div data-reveal="left">
            <p className="eyebrow">{t("Home.location.eyebrow")}</p>
            <h2 className="display mt-3 text-4xl text-olive-950 sm:text-5xl">{t("Home.location.title")}</h2>
            <div className="mt-8 space-y-6">
              <div className="flex gap-3">
                <Icon name="pin" className="mt-0.5 shrink-0 text-gold-500" />
                <p className="text-espresso-900">{address ?? `${business.city} · ${t("Common.pendingInfo")}`}</p>
              </div>
              <div className="flex gap-3">
                <Icon name="clock" className="mt-0.5 shrink-0 text-gold-500" />
                <HoursList hours={hours} className="w-full max-w-xs" />
              </div>
            </div>
            <ContactActions business={business} className="mt-8" />
            <Link href="/contacto" className={buttonClass("ghost", "md", "mt-4 -ml-4")}>
              {t("Nav.contact")} <Icon name="arrowRight" size={16} />
            </Link>
          </div>
          <div className="min-h-80" data-reveal="right">
            <MapEmbed src={mapEmbedSrc(business)} directions={directionsHref(business)} title={`${t("Contact.map")} · Café René`} />
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------- EVENTS */}
      <section className="bg-cream-100 py-24 lg:py-32">
        <div className="container-site grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <div data-reveal="image">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] shadow-lift">
              <Image src={images["home.events"]} alt={t("Common.providedPhoto")} fill sizes="(min-width: 1024px) 45vw, 92vw" className="object-cover" />
            </div>
          </div>
          <div data-reveal="stagger">
            <p className="eyebrow">{t("Home.events.eyebrow")}</p>
            <h2 className="display mt-3 text-5xl text-olive-950 lg:text-6xl">{t("Home.events.title")}</h2>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-espresso-700">{t("Home.events.body")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/contacto" className={buttonClass("primary", "md")}>
                {t("Home.events.cta")}
              </Link>
              <Link href="/reservas" className={buttonClass("ghost", "md")}>
                {t("Common.bookTable")} <Icon name="arrowRight" size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- RESERVE CTA */}
      <section className="relative overflow-hidden bg-olive-950 py-20 text-cream-50">
        <div aria-hidden className="parallax absolute inset-x-0 -inset-y-[15%]" style={{ ["--parallax" as string]: "10%" }}>
          <Image src="/images/cafe/local-ventanal.jpg" alt="" fill sizes="100vw" className="object-cover opacity-20" />
        </div>
        <div className="container-site relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center" data-reveal>
          <div>
            <h2 className="display text-4xl sm:text-5xl">{t("Home.reserveBand.title")}</h2>
            <p className="mt-3 text-cream-100/80">{t("Home.reserveBand.body")}</p>
          </div>
          <Link href="/reservas" className={buttonClass("gold", "lg")}>
            <Icon name="calendar" size={18} />
            {t("Common.bookTable")}
          </Link>
        </div>
      </section>
    </>
  );
}
