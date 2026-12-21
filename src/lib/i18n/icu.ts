import { parse, TYPE, type MessageFormatElement } from "@formatjs/icu-messageformat-parser";

export type IcuShape = { args: string[]; tags: string[]; complex: boolean };

function walk(elements: MessageFormatElement[], shape: { args: Set<string>; tags: Set<string>; complex: boolean }) {
  for (const el of elements) {
    switch (el.type) {
      case TYPE.argument:
      case TYPE.number:
      case TYPE.date:
      case TYPE.time:
        shape.args.add(el.value);
        break;
      case TYPE.select:
      case TYPE.plural:
        shape.complex = true;
        shape.args.add(el.value);
        for (const option of Object.values(el.options)) walk(option.value, shape);
        break;
      case TYPE.tag:
        shape.tags.add(el.value);
        walk(el.children, shape);
        break;
      default:
        break;
    }
  }
}

/** Parses an ICU message; returns null when the syntax is invalid. */
export function icuShape(message: string): IcuShape | null {
  try {
    const shape = { args: new Set<string>(), tags: new Set<string>(), complex: false };
    walk(parse(message), shape);
    return { args: [...shape.args].sort(), tags: [...shape.tags].sort(), complex: shape.complex };
  } catch {
    return null;
  }
}

/**
 * An override is valid when it parses and uses exactly the same variables
 * ({name}) and rich-text tags (<link>…</link>) as the default text.
 */
export function validateOverride(defaultText: string, override: string): string | null {
  const base = icuShape(defaultText);
  const next = icuShape(override);
  if (!next) return "Formato no válido: revisa las llaves { } y las etiquetas < >.";
  if (!base) return null;
  if (base.args.join() !== next.args.join()) {
    return base.args.length
      ? `Debe contener exactamente: ${base.args.map((a) => `{${a}}`).join(" ")}`
      : "No uses llaves { } en este texto.";
  }
  if (base.tags.join() !== next.tags.join()) {
    return base.tags.length ? `Debe mantener las etiquetas: ${base.tags.map((t) => `<${t}>…</${t}>`).join(" ")}` : "No uses etiquetas < > en este texto.";
  }
  return null;
}
