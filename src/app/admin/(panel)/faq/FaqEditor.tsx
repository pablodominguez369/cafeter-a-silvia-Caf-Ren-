"use client";

import { deleteFaq, saveFaq } from "@/actions/admin/collections";
import { ActionForm, ConfirmSubmit, SubmitButton } from "@/components/admin/forms";
import { LocaleFields } from "@/components/admin/LocaleFields";

const topics = { general: "General", reservations: "Reservas", menu: "Carta", hours: "Horarios", location: "Ubicación" } as const;

type Faq = { id: string; topic: keyof typeof topics; sort_order: number; is_active: boolean; questions: Record<string, string>; answers: Record<string, string> };

export function FaqEditor({ faq: f }: { faq: Faq | null }) {
  return (
    <details className="admin-card p-0 sm:p-0">
      <summary className="flex cursor-pointer items-center justify-between gap-3 px-5 py-4">
        <span className="font-semibold">{f ? f.questions.es : "+ Nueva pregunta"}</span>
        {f && (
          <span className="text-xs text-espresso-500">
            {topics[f.topic]}
            {!f.is_active && " · oculta"}
          </span>
        )}
      </summary>
      <div className="space-y-4 px-5 pb-5">
        <ActionForm action={saveFaq} resetOnSuccess={!f} className="space-y-4">
          <input type="hidden" name="id" value={f?.id ?? ""} />
          <LocaleFields name="question" label="Pregunta" values={f?.questions} maxLength={300} />
          <LocaleFields name="answer" label="Respuesta" values={f?.answers} multiline maxLength={3000} />
          <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
            <div>
              <label className="field-label" htmlFor={`t-${f?.id ?? "n"}`}>Tema</label>
              <select id={`t-${f?.id ?? "n"}`} name="topic" defaultValue={f?.topic ?? "general"} className="field-input">
                {Object.entries(topics).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor={`o-${f?.id ?? "n"}`}>Orden</label>
              <input id={`o-${f?.id ?? "n"}`} type="number" name="sort_order" min={0} defaultValue={f?.sort_order ?? 100} className="field-input" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="is_active" defaultChecked={f?.is_active ?? true} className="h-4 w-4 accent-olive-700" /> Visible
            </label>
          </div>
          <SubmitButton>{f ? "Guardar" : "Crear pregunta"}</SubmitButton>
        </ActionForm>
        {f && (
          <ActionForm action={deleteFaq}>
            <input type="hidden" name="id" value={f.id} />
            <ConfirmSubmit>Eliminar</ConfirmSubmit>
          </ActionForm>
        )}
      </div>
    </details>
  );
}
