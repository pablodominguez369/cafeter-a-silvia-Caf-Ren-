"use client";

import { deleteCategory, saveCategory, toggleProductFlag } from "@/actions/admin/menu";
import { ActionForm, ConfirmSubmit, FieldError, SubmitButton } from "@/components/admin/forms";
import { locales, localeNames } from "@/i18n/routing";
import { useActionState } from "react";
import { cn } from "@/lib/cn";

export function ProductFlag({ id, field, value }: { id: string; field: "is_available" | "is_featured" | "is_published"; value: boolean }) {
  const [state, action, pending] = useActionState(toggleProductFlag, null);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="field" value={field} />
      <input type="hidden" name="value" value={value ? "" : "on"} />
      <button
        type="submit"
        disabled={pending}
        aria-pressed={value}
        title={state && !state.ok ? state.message : undefined}
        className={cn(
          "relative h-6 w-11 rounded-full transition-colors disabled:opacity-50",
          value ? "bg-olive-700" : "bg-beige-300",
          state && !state.ok && "ring-2 ring-danger-600",
        )}
      >
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", value ? "left-[1.375rem]" : "left-0.5")} />
        <span className="sr-only">{value ? "Sí" : "No"}</span>
      </button>
    </form>
  );
}

type Category = { id: string; slug: string; sort_order: number; is_active: boolean };

export function CategoryEditor({ category, names, productCount }: { category: Category | null; names: Record<string, string>; productCount: number }) {
  return (
    <details className="rounded-xl border border-beige-300 open:bg-cream-50" open={!category ? false : undefined}>
      <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">
        {category ? `${names.es ?? category.slug} · ${productCount} producto(s)` : "+ Nueva categoría"}
      </summary>
      <ActionForm action={saveCategory} resetOnSuccess={!category} className="grid gap-3 px-4 pb-4 sm:grid-cols-2">
        <input type="hidden" name="id" value={category?.id ?? ""} />
        {locales.map((l) => (
          <div key={l}>
            <label className="field-label" htmlFor={`cat-${category?.id ?? "new"}-${l}`}>
              Nombre · {localeNames[l]}
              {l === "es" ? " *" : ""}
            </label>
            <input id={`cat-${category?.id ?? "new"}-${l}`} name={`name_${l}`} defaultValue={names[l] ?? ""} maxLength={80} className="field-input" />
            <FieldError name={`name_${l}`} />
          </div>
        ))}
        <div>
          <label className="field-label" htmlFor={`slug-${category?.id ?? "new"}`}>Identificador (para enlaces)</label>
          <input id={`slug-${category?.id ?? "new"}`} name="slug" defaultValue={category?.slug ?? ""} className="field-input" placeholder="tartas-caseras" />
          <FieldError name="slug" />
        </div>
        <div>
          <label className="field-label" htmlFor={`order-${category?.id ?? "new"}`}>Orden</label>
          <input id={`order-${category?.id ?? "new"}`} name="sort_order" type="number" min={0} defaultValue={category?.sort_order ?? 100} className="field-input" />
        </div>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="is_active" defaultChecked={category?.is_active ?? true} className="h-4 w-4 accent-olive-700" /> Visible en la web
        </label>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <SubmitButton>{category ? "Guardar categoría" : "Crear categoría"}</SubmitButton>
        </div>
      </ActionForm>
      {category && productCount === 0 && (
        <ActionForm action={deleteCategory} className="px-4 pb-4">
          <input type="hidden" name="id" value={category.id} />
          <ConfirmSubmit>Eliminar categoría</ConfirmSubmit>
        </ActionForm>
      )}
    </details>
  );
}
