"use client";

import { saveBusiness } from "@/actions/admin/business";
import { ActionForm, FieldError, SubmitButton } from "@/components/admin/forms";

type Values = Record<string, string | number | null | undefined>;

function F({ v, name, label, hint, type = "text", wide, placeholder }: { v: Values; name: string; label: string; hint?: string; type?: string; wide?: boolean; placeholder?: string }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <label htmlFor={name} className="field-label">{label}</label>
      <input id={name} name={name} type={type} defaultValue={v[name] ?? ""} placeholder={placeholder} className="field-input" />
      {hint && <p className="field-hint">{hint}</p>}
      <FieldError name={name} />
    </div>
  );
}

export function BusinessForm({ values: v }: { values: Values }) {
  return (
    <ActionForm action={saveBusiness} className="space-y-6">
      <section className="admin-card grid gap-4 sm:grid-cols-2">
        <h2 className="admin-h2 sm:col-span-2">Local</h2>
        <F v={v} name="name" label="Nombre comercial" />
        <div>
          <label htmlFor="price_range" className="field-label">Rango de precios</label>
          <select id="price_range" name="price_range" defaultValue={String(v.price_range ?? "")} className="field-input">
            <option value="">Sin indicar</option>
            <option value="€">€</option>
            <option value="€€">€€</option>
            <option value="€€€">€€€</option>
          </select>
        </div>
        <F v={v} name="address_line" label="Dirección (calle y número)" wide />
        <F v={v} name="postal_code" label="Código postal" />
        <F v={v} name="city" label="Ciudad" />
        <F v={v} name="region" label="Provincia / comunidad" />
        <div />
        <F v={v} name="latitude" label="Latitud" placeholder="42.34…" hint="Opcional. En Google Maps: clic derecho sobre el local → copiar coordenadas." />
        <F v={v} name="longitude" label="Longitud" placeholder="-3.70…" />
      </section>

      <section className="admin-card grid gap-4 sm:grid-cols-2">
        <h2 className="admin-h2 sm:col-span-2">Contacto y redes</h2>
        <F v={v} name="phone" label="Teléfono" type="tel" />
        <F v={v} name="whatsapp" label="WhatsApp (botón de chat)" type="tel" hint="Se abre un chat de WhatsApp; no tiene coste." />
        <F v={v} name="email" label="Correo público" type="email" />
        <F v={v} name="instagram_url" label="Instagram" placeholder="https://www.instagram.com/…" />
        <F v={v} name="google_maps_url" label="Enlace de Google Maps (ficha del local)" wide />
        <F v={v} name="google_review_url" label="Enlace para dejar reseña en Google" wide hint="En Google Business Profile → «Pedir reseñas»." />
      </section>

      <section className="admin-card grid gap-4 sm:grid-cols-2">
        <h2 className="admin-h2 sm:col-span-2">Datos legales</h2>
        <p className="text-sm text-espresso-500 sm:col-span-2">
          Obligatorios para el aviso legal (LSSI) y la política de privacidad (RGPD). Hasta que se completen, esas páginas muestran un aviso.
        </p>
        <F v={v} name="legal_name" label="Titular (persona o empresa)" />
        <F v={v} name="tax_id" label="NIF / CIF" />
      </section>

      <SubmitButton>Guardar datos</SubmitButton>
    </ActionForm>
  );
}
