import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { brand } from "@/config/brand";
import { signOut } from "@/actions/admin/auth";
import { AdminNav } from "@/components/admin/AdminNav";

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const session = await requireAdmin();
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="border-b border-beige-300 bg-olive-950 text-cream-100 lg:sticky lg:top-0 lg:h-dvh lg:border-b-0">
        <div className="flex items-center gap-3 px-5 py-4">
          <Image src={brand.logoMark.src} alt="" width={40} height={40} className="h-9 w-auto rounded bg-cream-50 p-0.5" />
          <div>
            <p className="font-serif text-lg leading-tight">Café René</p>
            <p className="text-[0.6875rem] uppercase tracking-widest text-cream-100/60">Panel</p>
          </div>
        </div>
        <AdminNav isOwner={session.role === "owner"} />
        <div className="hidden border-t border-white/10 px-5 py-4 text-xs text-cream-100/70 lg:block">
          <p className="truncate">{session.email}</p>
          <p className="mt-0.5">{session.role === "owner" ? "Propietario" : "Equipo"}</p>
          <div className="mt-3 flex gap-3">
            <Link href="/es" target="_blank" className="underline hover:text-cream-50">
              Ver web
            </Link>
            <form action={signOut}>
              <button type="submit" className="underline hover:text-cream-50">
                Cerrar sesión
              </button>
            </form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-6 sm:px-8 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
        <form action={signOut} className="mt-10 text-center lg:hidden">
          <button type="submit" className="text-sm text-espresso-500 underline">
            Cerrar sesión ({session.email})
          </button>
        </form>
      </main>
    </div>
  );
}
