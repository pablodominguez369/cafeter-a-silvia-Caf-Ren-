import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { adminClient, byLocale } from "@/lib/admin/data";
import { mediaUrl } from "@/lib/media";
import { formatPrice } from "@/lib/format";
import { EmptyState, Notice, PageHeader } from "@/components/admin/ui";
import { CategoryEditor, ProductFlag } from "./widgets";

export default async function MenuAdminPage({ searchParams }: PageProps<"/admin/carta">) {
  await requireAdmin();
  const sp = await searchParams;
  const supabase = await adminClient();
  const [cats, catT, prods, prodT] = await Promise.all([
    supabase.from("categories").select("id, slug, sort_order, is_active").order("sort_order"),
    supabase.from("category_translations").select("category_id, locale, name"),
    supabase.from("products").select("id, category_id, price_cents, image_path, is_available, is_featured, is_published, is_demo, sort_order").order("sort_order"),
    supabase.from("product_translations").select("product_id, locale, name"),
  ]);
  const catNames = byLocale(catT.data, "category_id");
  const prodNames = byLocale(prodT.data, "product_id");
  const categories = cats.data ?? [];
  const products = prods.data ?? [];

  return (
    <>
      <PageHeader
        title="Carta"
        description="Productos, precios, fotos, alérgenos y disponibilidad. Los cambios se publican en la web en segundos."
        actions={<Link href="/admin/carta/nuevo" className="admin-btn admin-btn-primary">Nuevo producto</Link>}
      />
      {sp.deleted && <Notice className="mb-4">Producto eliminado.</Notice>}
      {products.some((p) => p.is_demo) && (
        <Notice tone="warning" className="mb-4">
          Hay productos marcados como DEMO (se muestran con esa etiqueta en la web). Sustitúyelos por los reales o elimínalos antes de publicar.
        </Notice>
      )}

      <div className="space-y-6">
        {categories.map((c) => {
          const list = products.filter((p) => p.category_id === c.id);
          return (
            <section key={c.id} className="admin-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="admin-h2">
                  {catNames.get(c.id)?.es?.name ?? c.slug}
                  {!c.is_active && <span className="ml-2 align-middle text-sm text-espresso-500">(oculta)</span>}
                </h2>
                <Link href={`/admin/carta/nuevo?category=${c.id}`} className="text-sm font-semibold text-olive-800 underline">
                  + Añadir aquí
                </Link>
              </div>
              {list.length === 0 ? (
                <p className="mt-3 text-sm text-espresso-500">Sin productos. La categoría no aparece en la web hasta que tenga alguno.</p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th className="w-16" />
                        <th>Producto</th>
                        <th>Precio</th>
                        <th>Disponible</th>
                        <th>Destacado</th>
                        <th>Publicado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {list.map((p) => {
                        const img = mediaUrl(p.image_path);
                        return (
                          <tr key={p.id}>
                            <td>
                              {img ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={img} alt="" className="h-12 w-12 rounded-md object-cover" />
                              ) : (
                                <div className="h-12 w-12 rounded-md bg-cream-200" />
                              )}
                            </td>
                            <td>
                              <Link href={`/admin/carta/${p.id}`} className="font-semibold text-olive-900 hover:underline">
                                {prodNames.get(p.id)?.es?.name ?? "(sin nombre)"}
                              </Link>
                              {p.is_demo && <span className="admin-badge ml-2 bg-warning-600/15 text-warning-600">DEMO</span>}
                            </td>
                            <td className="tabular-nums">{formatPrice(p.price_cents, "es") ?? <span className="text-warning-600">Sin precio</span>}</td>
                            <td><ProductFlag id={p.id} field="is_available" value={p.is_available} /></td>
                            <td><ProductFlag id={p.id} field="is_featured" value={p.is_featured} /></td>
                            <td><ProductFlag id={p.id} field="is_published" value={p.is_published} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          );
        })}
        {categories.length === 0 && <EmptyState>No hay categorías.</EmptyState>}

        <section className="admin-card">
          <h2 className="admin-h2">Categorías</h2>
          <p className="mt-1 text-sm text-espresso-500">Nombre en cada idioma, orden y visibilidad.</p>
          <div className="mt-4 space-y-3">
            {categories.map((c) => (
              <CategoryEditor
                key={c.id}
                category={c}
                names={Object.fromEntries(Object.entries(catNames.get(c.id) ?? {}).map(([l, r]) => [l, r.name]))}
                productCount={products.filter((p) => p.category_id === c.id).length}
              />
            ))}
            <CategoryEditor category={null} names={{}} productCount={0} />
          </div>
        </section>
      </div>
    </>
  );
}
