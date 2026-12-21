import type { AppPathname } from "@/i18n/routing";

export const mainNav: { href: AppPathname; key: string }[] = [
  { href: "/carta", key: "menu" },
  { href: "/desayunos-y-brunch", key: "breakfast" },
  { href: "/galeria", key: "gallery" },
  { href: "/contacto", key: "contact" },
  { href: "/preguntas-frecuentes", key: "faq" },
];
