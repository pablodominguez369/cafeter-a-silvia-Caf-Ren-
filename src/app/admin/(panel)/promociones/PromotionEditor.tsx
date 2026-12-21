"use client";

import { deletePromotion, savePromotion } from "@/actions/admin/promotions";
import { ActionForm, ConfirmSubmit, FieldError, SubmitButton } from "@/components/admin/forms";
import { ImageField } from "@/components/admin/ImageField";
import { LocaleFields } from "@/components/admin/LocaleFields";

export type PromotionValues = {
  id: string;
  image_path: string | null;
  starts_on: string | null;
  ends_on: string | null;
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
  titles: Record<string, string>;
  descriptions: Record<string, string | null>;
  live: boolean;
};

export function PromotionEditor({ promo: p }: { promo: PromotionValues | null }) {
  return (
    <details className="admin-card p-0 sm:p-0">
      <summary className="flex cursor-pointer items-center justify-between gap-3 px-5 py-4">
        <span className="font-semibold">{p ? p.titles.es : "+ Nueva promoción"}</span>
        {p && (
          <span className={p.live ? "admin-badge bg-success-600/15 text-success-600" : "admin-badge bg-espresso-500/15 text-espresso-700"}>
            {p.live ? "Visible ahora" : "No visible"}
          </span>
        )}
      </summary>
      <div className="space-y-4 px-5 pb-5">
        <ActionForm action={savePromotion} resetOnSuccess={!p} className="space-y-4">
          <input type="hidden" name="id" value={p?.id ?? ""} />
          <LocaleFields name="title" label="Título" values={p?.titles} maxLength={120} />
          <LocaleFields name="description" label="Descripción" values={p?.descriptions} multiline required={false} maxLength={600} />
          <ImageField name="image_path" folder="promotions" defaultValue={p?.image_path} />
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="field-label" htmlFor={`s-${p?.id ?? "n"}`}>Desde (opcional)</label>
              <input id={`s-${p?.id ?? "n"}`} type="date" name="starts_on" defaultValue={p?.starts_on ?? ""} className="field-input" />
            </div>
            <div>
              <label className="field-label" htmlFor={`e-${p?.id ?? "n"}`}>Hasta (opcional)</label>
              <input id={`e-${p?.id ?? "n"}`} type="date" name="ends_on" defaultValue={p?.ends_on ?? ""} className="field-input" />
              <FieldError name="ends_on" />
            </div>
            <div>
              <label className="field-label" htmlFor={`o-${p?.id ?? "n"}`}>Orden</label>
              <input id={`o-${p?.id ?? "n"}`} type="number" name="sort_order" min={0} defaultValue={p?.sort_order ?? 100} className="field-input" />
            </div>
          </div>
          <div className="flex flex-wrap gap-5 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" name="is_active" defaultChecked={p?.is_active ?? false} className="h-4 w-4 accent-olive-700" /> Activa</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="is_featured" defaultChecked={p?.is_featured ?? false} className="h-4 w-4 accent-olive-700" /> Destacada</label>
          </div>
          <SubmitButton>{p ? "Guardar" : "Crear promoción"}</SubmitButton>
        </ActionForm>
        {p && (
          <ActionForm action={deletePromotion}>
            <input type="hidden" name="id" value={p.id} />
            <ConfirmSubmit>Eliminar promoción</ConfirmSubmit>
          </ActionForm>
        )}
      </div>
    </details>
  );
}
