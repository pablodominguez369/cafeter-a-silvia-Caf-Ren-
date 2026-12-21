import "server-only";
import es from "@/messages/es.json";
import en from "@/messages/en.json";
import de from "@/messages/de.json";
import fr from "@/messages/fr.json";
import type { Locale } from "@/i18n/routing";
import { flattenMessages } from "@/lib/i18n/merge-messages";
import { icuShape } from "@/lib/i18n/icu";

const all = { es, en, de, fr } as const;

/** Sections the owner can edit. Legal texts, allergens and day names stay in code. */
export const EDITABLE_NAMESPACES: Record<string, string> = {
  Home: "Portada",
  Breakfast: "Desayunos y brunch",
  Menu: "Carta",
  Gallery: "Galería",
  Contact: "Contacto",
  Faq: "Preguntas frecuentes",
  Reservations: "Reservas",
  Manage: "Gestión de reserva (cliente)",
  Header: "Cabecera",
  Footer: "Pie de página",
  Nav: "Menú de navegación",
  Common: "Textos comunes",
  Meta: "SEO: títulos y descripciones",
  Consent: "Aviso de cookies",
  NotFound: "Página no encontrada",
  Error: "Página de error",
};

export type EditableEntry = { key: string; defaultText: string; complex: boolean };

/** Default texts of one namespace for one locale, flattened ("Home.hero.title"). */
export function defaultEntries(namespace: string, locale: Locale): EditableEntry[] {
  const source = (all[locale] as Record<string, unknown>)[namespace];
  if (!source || typeof source !== "object") return [];
  const flat = flattenMessages(source as never, namespace);
  return Object.entries(flat).map(([key, defaultText]) => ({
    key,
    defaultText,
    // Plural/select messages are left read-only: too easy to break.
    complex: icuShape(defaultText)?.complex ?? true,
  }));
}
