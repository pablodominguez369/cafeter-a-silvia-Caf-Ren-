"use client";

import { saveSiteImage, saveTexts } from "@/actions/admin/content";
import { ActionForm, FieldError, SubmitButton } from "@/components/admin/forms";
import { ImageField } from "@/components/admin/ImageField";

type Entry = { key: string; defaultText: string; complex: boolean };

export function TextsForm({ namespace, locale, entries, values }: { namespace: string; locale: string; entries: Entry[]; values: Record<string, string> }) {
  return (
    <ActionForm action={saveTexts} className="admin-card space-y-5">
      <input type="hidden" name="namespace" value={namespace} />
      <input type="hidden" name="locale" value={locale} />
      <p className="text-sm text-espresso-500">
        Mantén tal cual lo que va entre llaves, como <code>{"{email}"}</code>, y las etiquetas como <code>{"<link>…</link>"}</code>: la web las
        sustituye automáticamente.
      </p>
      {entries.map((e) => {
        const name = `t:${e.key}`;
        const custom = values[e.key];
        const long = e.defaultText.length > 90;
        return (
          <div key={e.key} className="border-t border-beige-300/60 pt-4">
            <label htmlFor={name} className="flex flex-wrap items-baseline justify-between gap-2">
              <code className="text-xs text-espresso-500">{e.key.replace(`${namespace}.`, "")}</code>
              {custom && <span className="admin-badge bg-olive-100 text-olive-800">Personalizado</span>}
            </label>
            {e.complex ? (
              <p className="mt-1 rounded-lg bg-cream-100 px-3 py-2 text-sm text-espresso-700" title="Texto con plurales: se edita en el código">
                {e.defaultText} <span className="text-xs text-espresso-500">(no editable)</span>
              </p>
            ) : long ? (
              <textarea id={name} name={name} rows={3} defaultValue={custom ?? e.defaultText} className="field-input mt-1" />
            ) : (
              <input id={name} name={name} defaultValue={custom ?? e.defaultText} className="field-input mt-1" />
            )}
            {custom && !e.complex && <p className="field-hint">Original: {e.defaultText}</p>}
            <FieldError name={name} />
          </div>
        );
      })}
      <div className="sticky bottom-4">
        <SubmitButton className="shadow-lg">Guardar textos</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function SiteImageEditor({ slot, label, value, isCustom }: { slot: string; label: string; value: string; isCustom: boolean }) {
  return (
    <ActionForm action={saveSiteImage} className="admin-card">
      <input type="hidden" name="slot" value={slot} />
      <ImageField name="image_path" folder="site" defaultValue={value} label={label} allowRemove={isCustom} />
      {isCustom && <p className="field-hint">«Quitar imagen» y guardar restaura la foto original.</p>}
      <SubmitButton className="mt-3">Guardar</SubmitButton>
    </ActionForm>
  );
}
