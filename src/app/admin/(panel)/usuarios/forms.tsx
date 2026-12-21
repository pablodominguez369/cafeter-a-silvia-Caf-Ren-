"use client";

import { createAdminUser, removeAdminUser } from "@/actions/admin/users";
import { ActionForm, ConfirmSubmit, FieldError, SubmitButton } from "@/components/admin/forms";

export function CreateUserForm() {
  return (
    <ActionForm action={createAdminUser} resetOnSuccess className="mt-4 grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="u-email" className="field-label">Correo</label>
        <input id="u-email" name="email" type="email" autoComplete="off" className="field-input" />
        <FieldError name="email" />
      </div>
      <div>
        <label htmlFor="u-name" className="field-label">Nombre (opcional)</label>
        <input id="u-name" name="display_name" maxLength={60} className="field-input" />
      </div>
      <div>
        <label htmlFor="u-role" className="field-label">Rol</label>
        <select id="u-role" name="role" defaultValue="staff" className="field-input">
          <option value="staff">Equipo</option>
          <option value="owner">Propietario</option>
        </select>
      </div>
      <div>
        <label htmlFor="u-pw" className="field-label">Contraseña inicial</label>
        <input id="u-pw" name="password" type="password" autoComplete="new-password" className="field-input" />
        <p className="field-hint">Mínimo 10 caracteres, con letras y números.</p>
        <FieldError name="password" />
      </div>
      <div className="sm:col-span-2">
        <SubmitButton>Crear cuenta</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function RemoveUserButton({ userId }: { userId: string }) {
  return (
    <ActionForm action={removeAdminUser}>
      <input type="hidden" name="user_id" value={userId} />
      <ConfirmSubmit>Quitar acceso</ConfirmSubmit>
    </ActionForm>
  );
}
