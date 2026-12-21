"use client";

import { deleteProduct, saveProduct } from "@/actions/admin/menu";
import { ActionForm, ConfirmSubmit, FieldError, SubmitButton } from "@/components/admin/forms";
import { ImageField } from "@/components/admin/ImageField";
import { LocaleFields } from "@/components/admin/LocaleFields";
import { ALLERGENS } from "@/lib/allergens";

const allergenLabel: Record<string, string> = {
  gluten: "Gluten",
  crustaceans: "Crustáceos",
  eggs: "Huevo",
  fish: "Pescado",
  peanuts: "Cacahuetes",
  soy: "Soja",
  milk: "Lácteos",
  nuts: "Frutos de cáscara",
  celery: "Apio",
  mustard: "Mostaza",
  sesame: "Sésamo",
  sulphites: "Sulfitos",
  lupin: "Altramuces",
  molluscs: "Moluscos",
};

export type ProductFormValues = {
  id: string;
  category_id: string;
  price_cents: number | null;
  image_path: string | null;
  allergens: string[];
  is_available: boolean;
  is_featured: boolean;
  is_published: boolean;
  is_demo: boolean;
  sort_order: number;
  names: Record<string, string>;
  descriptions: Record<string, string | null>;
};

export function ProductForm({ values: v, categories }: { values: ProductFormValues; categories: { id: string; name: string }[] }) {
  return (
    <div className="space-y-6">
      <ActionForm action={saveProduct} className="admin-card space-y-5">
        <input type="hidden" name="id" value={v.id} />
        <LocaleFields name="name" label="Nombre" values={v.names} maxLength={120} />
        <LocaleFields name="description" label="Descripción (opcional)" values={v.descriptions} multiline required={false} maxLength={500} />

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="category_id" className="field-label">Categoría</label>
            <select id="category_id" name="category_id" defaultValue={v.category_id} className="field-input">
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <FieldError name="category_id" />
          </div>
          <div>
            <label htmlFor="price" className="field-label">Precio (€)</label>
            <input
              id="price"
              name="price"
              inputMode="decimal"
              placeholder="Vacío = «Consultar precio»"
              defaultValue={v.price_cents === null ? "" : (v.price_cents / 100).toFixed(2).replace(".", ",")}
              className="field-input"
            />
            <FieldError name="price" />
          </div>
          <div>
            <label htmlFor="sort_order" className="field-label">Orden</label>
            <input id="sort_order" name="sort_order" type="number" min={0} defaultValue={v.sort_order} className="field-input" />
          </div>
        </div>

        <ImageField name="image_path" folder="products" defaultValue={v.image_path} label="Foto del producto" />

        <fieldset>
          <legend className="field-label">Alérgenos (Reglamento UE 1169/2011)</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ALLERGENS.map((a) => (
              <label key={a} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="allergens" value={a} defaultChecked={v.allergens.includes(a)} className="h-4 w-4 accent-olive-700" />
                {allergenLabel[a]}
              </label>
            ))}
          </div>
          <p className="field-hint">Debe revisarlo el establecimiento: la información de alérgenos es responsabilidad legal del local.</p>
        </fieldset>

        <div className="grid gap-2 text-sm sm:grid-cols-2">
          <label className="flex items-center gap-2"><input type="checkbox" name="is_published" defaultChecked={v.is_published} className="h-4 w-4 accent-olive-700" /> Publicado en la web</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="is_available" defaultChecked={v.is_available} className="h-4 w-4 accent-olive-700" /> Disponible hoy (si no, se muestra «Agotado»)</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="is_featured" defaultChecked={v.is_featured} className="h-4 w-4 accent-olive-700" /> Destacado en la portada</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="is_demo" defaultChecked={v.is_demo} className="h-4 w-4 accent-olive-700" /> Producto de demostración (etiqueta DEMO)</label>
        </div>

        <SubmitButton>Guardar producto</SubmitButton>
      </ActionForm>

      {v.id && (
        <ActionForm action={deleteProduct} className="admin-card">
          <input type="hidden" name="id" value={v.id} />
          <p className="mb-3 text-sm text-espresso-500">Eliminar borra el producto de forma definitiva. Si solo quieres ocultarlo, desmarca «Publicado».</p>
          <ConfirmSubmit>Eliminar producto</ConfirmSubmit>
        </ActionForm>
      )}
    </div>
  );
}
