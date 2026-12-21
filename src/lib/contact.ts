import type { BusinessInfo } from "@/lib/types";

const digits = (value: string) => value.replace(/[^\d+]/g, "");

export function telHref(phone: string) {
  return `tel:${digits(phone)}`;
}

/** Official click-to-chat link: https://wa.me/<number in international format without +> */
export function whatsappHref(number: string, text?: string) {
  let n = number.replace(/\D/g, "");
  if (n.length === 9) n = `34${n}`; // Spanish number without prefix
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function fullAddress(b: BusinessInfo): string | null {
  if (!b.address_line) return null;
  return [b.address_line, [b.postal_code, b.city].filter(Boolean).join(" "), "España"].filter(Boolean).join(", ");
}

/** Link that opens Google Maps directions (no API key needed). */
export function directionsHref(b: BusinessInfo): string | null {
  if (b.google_maps_url) return b.google_maps_url;
  const address = fullAddress(b);
  if (b.latitude !== null && b.longitude !== null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${b.latitude},${b.longitude}`;
  }
  if (address) return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${b.name}, ${address}`)}`;
  return null;
}

/** Keyless Google Maps embed URL (loaded only after consent). */
export function mapEmbedSrc(b: BusinessInfo): string | null {
  const address = fullAddress(b);
  const q =
    b.latitude !== null && b.longitude !== null ? `${b.latitude},${b.longitude}` : address ? `${b.name}, ${address}` : null;
  if (!q) return null;
  return `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed`;
}
