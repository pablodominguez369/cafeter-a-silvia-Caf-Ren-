"use client";

import { changeOwnPassword } from "@/actions/admin/users";
import { ActionForm, FieldError, SubmitButton } from "@/components/admin/forms";

export function PasswordForm() {
  return (
    <ActionForm action={changeOwnPassword} resetOnSuccess className="mt-4 space-y-4">
      <div>
        <label htmlFor="pw" className="field-label">Nueva contraseña</label>
        <input id="pw" name="password" type="password" autoComplete="new-password" className="field-input" />
        <FieldError name="password" />
      </div>
      <div>
        <label htmlFor="pw2" className="field-label">Repite la contraseña</label>
        <input id="pw2" name="confirm" type="password" autoComplete="new-password" className="field-input" />
        <FieldError name="confirm" />
      </div>
      <SubmitButton>Cambiar contraseña</SubmitButton>
    </ActionForm>
  );
}
