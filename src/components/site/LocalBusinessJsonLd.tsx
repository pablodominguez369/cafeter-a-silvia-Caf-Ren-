import { getBusinessInfo, getOpeningHours } from "@/lib/data/business";
import { getPublicBookingInfo } from "@/lib/data/booking-info";
import { absoluteUrl, localizedUrl } from "@/lib/seo/metadata";
import type { Locale } from "@/i18n/routing";

const dayNames = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/**
 * schema.org CafeOrCoffeeShop structured data.
 * Only confirmed data is included: fields stay out until the owner fills them.
 * No ratings are added (never invented).
 */
export async function LocalBusinessJsonLd({ locale }: { locale: Locale }) {
  const [b, hours, booking] = await Promise.all([getBusinessInfo(), getOpeningHours(), getPublicBookingInfo()]);

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "CafeOrCoffeeShop",
    "@id": `${absoluteUrl("/")}#business`,
    name: b.name,
    url: localizedUrl("/", locale),
    image: [absoluteUrl("/images/cafe/interior-salon.jpg"), absoluteUrl("/images/cafe/latte-art-corazon.jpg")],
    logo: absoluteUrl("/brand/logo-full.png"),
    servesCuisine: ["Café", "Desayunos", "Brunch", "Pastelería"],
    hasMenu: localizedUrl("/carta", locale),
    address: {
      "@type": "PostalAddress",
      addressLocality: b.city,
      ...(b.region ? { addressRegion: b.region } : {}),
      addressCountry: b.country_code,
      ...(b.address_line ? { streetAddress: b.address_line } : {}),
      ...(b.postal_code ? { postalCode: b.postal_code } : {}),
    },
  };

  if (b.latitude !== null && b.longitude !== null) {
    data.geo = { "@type": "GeoCoordinates", latitude: b.latitude, longitude: b.longitude };
  }
  if (b.phone) data.telephone = b.phone;
  if (b.email) data.email = b.email;
  if (b.price_range) data.priceRange = b.price_range;
  if (b.google_maps_url) data.hasMap = b.google_maps_url;
  if (b.instagram_url) data.sameAs = [b.instagram_url];
  if (booking.is_enabled) data.acceptsReservations = localizedUrl("/reservas", locale);
  if (hours.length > 0) {
    data.openingHoursSpecification = hours.map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${dayNames[h.weekday]}`,
      opens: h.opens_at.slice(0, 5),
      closes: h.closes_at.slice(0, 5),
    }));
  }

  return (
    <script
      type="application/ld+json"
      // JSON.stringify output with "<" escaped to prevent breaking out of the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
