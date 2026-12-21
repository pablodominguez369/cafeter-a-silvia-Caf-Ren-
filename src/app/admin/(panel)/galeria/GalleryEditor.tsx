"use client";

import { useState } from "react";
import { deleteGalleryImage, saveGalleryImage } from "@/actions/admin/collections";
import { ActionForm, ConfirmSubmit, FieldError, SubmitButton } from "@/components/admin/forms";
import { ImageField } from "@/components/admin/ImageField";
import { LocaleFields } from "@/components/admin/LocaleFields";

const categories = { interior: "Interior", terrace: "Terraza", products: "Productos", drinks: "Bebidas", breakfast: "Desayunos", brunch: "Brunch" } as const;

type GalleryImage = {
  id: string;
  image_path: string;
  category: keyof typeof categories;
  width: number | null;
  height: number | null;
  sort_order: number;
  is_active: boolean;
  alts: Record<string, string>;
};

export function GalleryEditor({ image: g }: { image: GalleryImage | null }) {
  const [size, setSize] = useState({ width: g?.width ?? "", height: g?.height ?? "" });
  return (
    <div className="admin-card">
      <h2 className="mb-3 font-semibold">{g ? (g.alts.es ?? "Foto") : "Añadir foto"}</h2>
      <ActionForm action={saveGalleryImage} resetOnSuccess={!g} className="space-y-4">
        <input type="hidden" name="id" value={g?.id ?? ""} />
        <input type="hidden" name="width" value={size.width} />
        <input type="hidden" name="height" value={size.height} />
        <ImageField
          name="image_path"
          folder="gallery"
          defaultValue={g?.image_path}
          allowRemove={false}
          label="Foto"
          onUploaded={({ width, height }) => setSize({ width: width || "", height: height || "" })}
        />
        <FieldError name="image_path" />
        <LocaleFields name="alt" label="Descripción de la foto (texto alternativo)" values={g?.alts} maxLength={300} />
        <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
          <div>
            <label className="field-label" htmlFor={`c-${g?.id ?? "n"}`}>Categoría</label>
            <select id={`c-${g?.id ?? "n"}`} name="category" defaultValue={g?.category ?? "interior"} className="field-input">
              {Object.entries(categories).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor={`o-${g?.id ?? "n"}`}>Orden</label>
            <input id={`o-${g?.id ?? "n"}`} type="number" name="sort_order" min={0} defaultValue={g?.sort_order ?? 100} className="field-input" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="is_active" defaultChecked={g?.is_active ?? true} className="h-4 w-4 accent-olive-700" /> Visible
          </label>
        </div>
        <SubmitButton>{g ? "Guardar" : "Añadir a la galería"}</SubmitButton>
      </ActionForm>
      {g && (
        <ActionForm action={deleteGalleryImage} className="mt-3">
          <input type="hidden" name="id" value={g.id} />
          <ConfirmSubmit>Eliminar de la galería</ConfirmSubmit>
        </ActionForm>
      )}
    </div>
  );
}
