import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { adminClient, byLocale } from "@/lib/admin/data";
import { Notice, PageHeader } from "@/components/admin/ui";
import { ProductForm, type ProductFormValues } from "./ProductForm";

export default async function ProductEditPage({ params, searchParams }: PageProps<"/admin/carta/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const isNew = id === "nuevo";
  if (!isNew && !/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await adminClient();
  const [cats, catT] = await Promise.all([
    supabase.from("categories").select("id, slug").order("sort_order"),
    supabase.from("category_translations").select("category_id, locale, name").eq("locale", "es"),
  ]);
  const catNames = byLocale(catT.data, "category_id");
  const categories = (cats.data ?? []).map((c) => ({ id: c.id, name: catNames.get(c.id)?.es?.name ?? c.slug }));

  let values: ProductFormValues = {
    id: "",
    category_id: typeof sp.category === "string" ? sp.category : (categories[0]?.id ?? ""),
    price_cents: null,
    image_path: null,
    allergens: [],
    is_available: true,
    is_featured: false,
    is_published: true,
    is_demo: false,
    sort_order: 100,
    names: {},
    descriptions: {},
  };

  if (!isNew) {
    const [{ data: p }, { data: t }] = await Promise.all([
      supabase.from("products").select("*").eq("id", id).maybeSingle(),
      supabase.from("product_translations").select("locale, name, description").eq("product_id", id),
    ]);
    if (!p) notFound();
    values = {
      ...values,
      ...p,
      names: Object.fromEntries((t ?? []).map((r) => [r.locale, r.name])),
      descriptions: Object.fromEntries((t ?? []).map((r) => [r.locale, r.description])),
    };
  }

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/carta" className="text-olive-800 underline">← Carta</Link>
      </p>
      <PageHeader title={isNew ? "Nuevo producto" : (values.names.es ?? "Producto")} />
      {sp.created && <Notice className="mb-4">Producto creado.</Notice>}
      <ProductForm values={values} categories={categories} />
    </>
  );
}
