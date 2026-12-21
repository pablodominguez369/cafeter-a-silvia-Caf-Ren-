"use client";

import { deleteReview, saveReview } from "@/actions/admin/collections";
import { ActionForm, ConfirmSubmit, FieldError, SubmitButton } from "@/components/admin/forms";
import { locales, localeNames } from "@/i18n/routing";

type Review = {
  id: string;
  author_name: string;
  rating: number;
  body: string;
  locale: string | null;
  source: string;
  source_url: string;
  review_date: string | null;
  is_published: boolean;
};

export function ReviewEditor({ review: r }: { review: Review | null }) {
  const k = r?.id ?? "n";
  return (
    <details className="admin-card p-0 sm:p-0">
      <summary className="flex cursor-pointer items-center justify-between gap-3 px-5 py-4">
        <span className="font-semibold">{r ? `${r.author_name} · ${"★".repeat(r.rating)}` : "+ Añadir reseña"}</span>
        {r && <span className="text-xs text-espresso-500">{r.is_published ? "Publicada" : "No publicada"}</span>}
      </summary>
      <div className="space-y-4 px-5 pb-5">
        <ActionForm action={saveReview} resetOnSuccess={!r} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={r?.id ?? ""} />
          <div>
            <label className="field-label" htmlFor={`a-${k}`}>Autor (como aparece en la fuente)</label>
            <input id={`a-${k}`} name="author_name" defaultValue={r?.author_name} maxLength={120} className="field-input" />
            <FieldError name="author_name" />
          </div>
          <div>
            <label className="field-label" htmlFor={`r-${k}`}>Puntuación</label>
            <select id={`r-${k}`} name="rating" defaultValue={r?.rating ?? 5} className="field-input">
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} ★</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor={`b-${k}`}>Texto (literal)</label>
            <textarea id={`b-${k}`} name="body" rows={4} maxLength={2000} defaultValue={r?.body} className="field-input" />
            <FieldError name="body" />
          </div>
          <div>
            <label className="field-label" htmlFor={`s-${k}`}>Fuente</label>
            <select id={`s-${k}`} name="source" defaultValue={r?.source ?? "google"} className="field-input">
              <option value="google">Google</option>
              <option value="tripadvisor">Tripadvisor</option>
              <option value="other">Otra</option>
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor={`u-${k}`}>Enlace a la reseña original</label>
            <input id={`u-${k}`} name="source_url" type="url" defaultValue={r?.source_url} placeholder="https://…" className="field-input" />
            <FieldError name="source_url" />
          </div>
          <div>
            <label className="field-label" htmlFor={`d-${k}`}>Fecha</label>
            <input id={`d-${k}`} name="review_date" type="date" defaultValue={r?.review_date ?? ""} className="field-input" />
          </div>
          <div>
            <label className="field-label" htmlFor={`l-${k}`}>Idioma</label>
            <select id={`l-${k}`} name="locale" defaultValue={r?.locale ?? ""} className="field-input">
              <option value="">—</option>
              {locales.map((l) => (
                <option key={l} value={l}>{localeNames[l]}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2 text-sm sm:col-span-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="is_published" defaultChecked={r?.is_published ?? false} className="h-4 w-4 accent-olive-700" /> Publicar en la web
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="confirm_real" className="h-4 w-4 accent-olive-700" /> Confirmo que es una reseña real y el texto es literal
            </label>
            <FieldError name="confirm_real" />
          </div>
          <div className="sm:col-span-2">
            <SubmitButton>{r ? "Guardar" : "Añadir reseña"}</SubmitButton>
          </div>
        </ActionForm>
        {r && (
          <ActionForm action={deleteReview}>
            <input type="hidden" name="id" value={r.id} />
            <ConfirmSubmit>Eliminar</ConfirmSubmit>
          </ActionForm>
        )}
      </div>
    </details>
  );
}
