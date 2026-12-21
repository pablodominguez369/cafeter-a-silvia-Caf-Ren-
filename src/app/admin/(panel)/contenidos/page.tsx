import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { adminClient } from "@/lib/admin/data";
import { defaultEntries, EDITABLE_NAMESPACES } from "@/lib/admin/messages";
import { SITE_IMAGE_SLOTS } from "@/lib/data/content";
import { locales, localeNames, type Locale } from "@/i18n/routing";
import { PageHeader } from "@/components/admin/ui";
import { cn } from "@/lib/cn";
import { SiteImageEditor, TextsForm } from "./editors";

const slotLabels: Record<string, string> = {
  "home.hero": "Portada · imagen principal",
  "home.intro": "Portada · introducción",
  "home.breakfast": "Portada · desayunos",
  "home.savory": "Portada · salado",
  "home.patisserie": "Portada · pastelería",
  "home.events": "Portada · celebraciones",
  "breakfast.hero": "Desayunos · cabecera",
  "breakfast.combos": "Desayunos · desayunos completos",
  "breakfast.custom": "Desayunos · a tu gusto",
  "breakfast.toasts": "Desayunos · tostadas",
  "breakfast.savory": "Desayunos · pulgas y bocadillos",
  "breakfast.patisserie": "Desayunos · pastelería francesa",
  "contact.hero": "Contacto · cabecera",
  "reservations.aside": "Reservas · lateral",
};

export default async function ContentPage({ searchParams }: PageProps<"/admin/contenidos">) {
  await requireAdmin();
  const sp = await searchParams;
  const tab = sp.tab === "images" ? "images" : "texts";
  const namespace = typeof sp.ns === "string" && sp.ns in EDITABLE_NAMESPACES ? sp.ns : "Home";
  const locale: Locale = locales.includes(sp.locale as Locale) ? (sp.locale as Locale) : "es";

  const supabase = await adminClient();
  const header = (
    <PageHeader
      title="Textos e imágenes"
      description="Cambia los textos de la web en cada idioma y las fotos de las secciones fijas. Si dejas un texto vacío, se usa el original."
    />
  );
  const tabs = (
    <div className="mb-6 flex gap-1 rounded-lg bg-cream-200/60 p-1 text-sm sm:w-fit">
      <Link href="/admin/contenidos" className={cn("rounded-md px-4 py-2", tab === "texts" && "bg-white font-semibold shadow-sm")}>Textos</Link>
      <Link href="/admin/contenidos?tab=images" className={cn("rounded-md px-4 py-2", tab === "images" && "bg-white font-semibold shadow-sm")}>Imágenes</Link>
    </div>
  );

  if (tab === "images") {
    const { data } = await supabase.from("site_images").select("slot, image_path");
    const current = new Map((data ?? []).map((r) => [r.slot, r.image_path]));
    return (
      <>
        {header}
        {tabs}
        <div className="grid gap-4 md:grid-cols-2">
          {Object.entries(SITE_IMAGE_SLOTS).map(([slot, def]) => (
            <SiteImageEditor key={slot} slot={slot} label={slotLabels[slot] ?? slot} value={current.get(slot) ?? def} isCustom={current.has(slot)} />
          ))}
        </div>
      </>
    );
  }

  const entries = defaultEntries(namespace, locale);
  const { data: overrides } = await supabase
    .from("content_blocks")
    .select("key, value")
    .eq("locale", locale)
    .like("key", `${namespace}.%`);
  const values = Object.fromEntries((overrides ?? []).map((o) => [o.key, o.value]));

  return (
    <>
      {header}
      {tabs}
      <form className="admin-card mb-4 flex flex-wrap items-end gap-3" action="/admin/contenidos">
        <div>
          <label htmlFor="ns" className="field-label">Sección</label>
          <select id="ns" name="ns" defaultValue={namespace} className="field-input">
            {Object.entries(EDITABLE_NAMESPACES).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="locale" className="field-label">Idioma</label>
          <select id="locale" name="locale" defaultValue={locale} className="field-input">
            {locales.map((l) => (
              <option key={l} value={l}>{localeNames[l]}</option>
            ))}
          </select>
        </div>
        <button type="submit" className="admin-btn admin-btn-secondary">Abrir</button>
      </form>
      <TextsForm key={`${namespace}-${locale}`} namespace={namespace} locale={locale} entries={entries} values={values} />
    </>
  );
}
