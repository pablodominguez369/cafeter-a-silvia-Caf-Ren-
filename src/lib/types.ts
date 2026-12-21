import type { Locale } from "@/i18n/routing";

export type ReservationStatus = "pending" | "confirmed" | "rejected" | "cancelled";

export interface BusinessInfo {
  name: string;
  legal_name: string | null;
  tax_id: string | null;
  address_line: string | null;
  postal_code: string | null;
  city: string;
  region: string | null;
  country_code: string;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  instagram_url: string | null;
  google_maps_url: string | null;
  google_review_url: string | null;
  price_range: string | null;
}

export interface OpeningHour {
  id: string;
  weekday: number; // ISO 1 = Monday
  opens_at: string; // HH:MM:SS
  closes_at: string;
}

export interface Category {
  id: string;
  slug: string;
  sort_order: number;
  name: string;
  description: string | null;
}

export interface Product {
  id: string;
  category_id: string;
  category_slug: string;
  name: string;
  description: string | null;
  price_cents: number | null;
  image_url: string | null;
  allergens: string[];
  is_available: boolean;
  is_featured: boolean;
  is_demo: boolean;
}

export interface Promotion {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  starts_on: string | null;
  ends_on: string | null;
  is_featured: boolean;
}

export interface Faq {
  id: string;
  topic: string;
  question: string;
  answer: string;
}

export interface GalleryImage {
  id: string;
  url: string;
  category: "interior" | "terrace" | "products" | "drinks" | "breakfast" | "brunch";
  width: number | null;
  height: number | null;
  alt: string;
}

export interface Review {
  id: string;
  author_name: string;
  rating: number;
  body: string;
  source: string;
  source_url: string;
  review_date: string | null;
}

export interface PublicReservation {
  id: string;
  code: string;
  date: string;
  start_time: string;
  end_time: string;
  party_size: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  notes: string | null;
  locale: Locale;
  status: ReservationStatus;
  source: "web" | "admin";
  created_at: string;
}
