import { locales, localeNames, type Locale } from "@/i18n/routing";
import { FieldError } from "./forms";

/**
 * One input per language (`${name}_${locale}`). Spanish is required and
 * the others fall back to Spanish on the public site when left empty.
 */
export function LocaleFields({
  name,
  label,
  values,
  multiline = false,
  required = true,
  maxLength = 500,
}: {
  name: string;
  label: string;
  values?: Partial<Record<Locale, string | null>>;
  multiline?: boolean;
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <fieldset className="rounded-xl border border-beige-300 p-4">
      <legend className="px-1 text-sm font-semibold text-olive-900">{label}</legend>
      <div className="grid gap-3 md:grid-cols-2">
        {locales.map((l) => {
          const id = `${name}_${l}`;
          return (
            <div key={l}>
              <label htmlFor={id} className="mb-1 block text-xs font-semibold uppercase tracking-wide text-espresso-500">
                {localeNames[l]}
                {l === "es" && required ? " *" : ""}
              </label>
              {multiline ? (
                <textarea id={id} name={id} rows={3} maxLength={maxLength} defaultValue={values?.[l] ?? ""} className="field-input" />
              ) : (
                <input id={id} name={id} maxLength={maxLength} defaultValue={values?.[l] ?? ""} className="field-input" />
              )}
              <FieldError name={id} />
            </div>
          );
        })}
      </div>
      <p className="field-hint mt-2">Si dejas vacío un idioma, se mostrará el texto en español.</p>
    </fieldset>
  );
}
