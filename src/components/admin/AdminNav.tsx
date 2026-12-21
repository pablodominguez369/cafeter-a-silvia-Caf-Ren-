"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const items: { href: string; label: string; ownerOnly?: boolean }[] = [
  { href: "/admin", label: "Resumen" },
  { href: "/admin/reservas", label: "Reservas" },
  { href: "/admin/disponibilidad", label: "Disponibilidad" },
  { href: "/admin/carta", label: "Carta" },
  { href: "/admin/promociones", label: "Promociones" },
  { href: "/admin/contenidos", label: "Textos e imágenes" },
  { href: "/admin/faq", label: "Preguntas frecuentes" },
  { href: "/admin/galeria", label: "Galería" },
  { href: "/admin/resenas", label: "Reseñas" },
  { href: "/admin/negocio", label: "Datos del negocio", ownerOnly: true },
  { href: "/admin/usuarios", label: "Usuarios", ownerOnly: true },
  { href: "/admin/cuenta", label: "Mi cuenta" },
];

export function AdminNav({ isOwner }: { isOwner: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Panel" className="overflow-x-auto px-3 pb-3 lg:pb-0">
      <ul className="flex gap-1 lg:flex-col">
        {items
          .filter((i) => !i.ownerOnly || isOwner)
          .map((i) => {
            const active = i.href === "/admin" ? pathname === "/admin" : pathname.startsWith(i.href);
            return (
              <li key={i.href}>
                <Link
                  href={i.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "block whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors",
                    active ? "bg-cream-50 font-semibold text-olive-950" : "text-cream-100/80 hover:bg-white/10 hover:text-cream-50",
                  )}
                >
                  {i.label}
                </Link>
              </li>
            );
          })}
      </ul>
    </nav>
  );
}
