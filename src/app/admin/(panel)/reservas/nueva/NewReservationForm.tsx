"use client";

import { createAdminReservation } from "@/actions/admin/reservations";
import { ActionForm, FieldError, SubmitButton } from "@/components/admin/forms";
import { locales, localeNames } from "@/i18n/routing";

export function NewReservationForm({ idempotencyKey, today }: { idempotencyKey: string; today: string }) {
  return (
    <ActionForm action={createAdminReservation} className="admin-card grid gap-4 sm:grid-cols-2">
      {/* Same key on accidental double submit => only one reservation. Reload the page for another booking. */}
      <input type="hidden" name="idempotency_key" value={idempotencyKey} />
      <Field label="Fecha" name="date"><input type="date" name="date" min={today} defaultValue={today} className="field-input" required /></Field>
      <Field label="Hora" name="time"><input type="time" name="time" step={300} className="field-input" required /></Field>
      <Field label="Personas" name="party"><input type="number" name="party" min={1} max={200} defaultValue={2} className="field-input" required /></Field>
      <Field label="Nombre" name="name"><input name="name" maxLength={120} className="field-input" required /></Field>
      <Field label="Correo" name="email"><input type="email" name="email" className="field-input" required /></Field>
      <Field label="Teléfono" name="phone"><input type="tel" name="phone" className="field-input" required /></Field>
      <Field label="Idioma del cliente" name="locale">
        <select name="locale" defaultValue="es" className="field-input">
          {locales.map((l) => <option key={l} value={l}>{localeNames[l]}</option>)}
        </select>
      </Field>
      <Field label="Comentario" name="notes" wide><textarea name="notes" rows={2} maxLength={500} className="field-input" /></Field>
      <div className="space-y-2 text-sm sm:col-span-2">
        <label className="flex items-center gap-2"><input type="checkbox" name="force" className="h-4 w-4 accent-olive-700" /> Ignorar capacidad</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="notify" defaultChecked className="h-4 w-4 accent-olive-700" /> Enviar confirmación al cliente por correo (si está configurado)</label>
      </div>
      <div className="sm:col-span-2">
        <SubmitButton>Crear reserva</SubmitButton>
      </div>
    </ActionForm>
  );
}

function Field({ label, name, wide, children }: { label: string; name: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <label className="field-label">
        {label}
        {children}
      </label>
      <FieldError name={name} />
    </div>
  );
}
