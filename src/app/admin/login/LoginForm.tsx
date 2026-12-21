"use client";

import { useActionState, useState, startTransition } from "react";
import { signIn } from "@/actions/admin/auth";
import { FormMessage } from "@/components/admin/forms";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, null);
  const [email, setEmail] = useState("");
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <div>
        <label htmlFor="email" className="field-label">
          Correo electrónico
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field-input"
        />
      </div>
      <div>
        <label htmlFor="password" className="field-label">
          Contraseña
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field-input" />
      </div>
      <button type="submit" disabled={pending} className="admin-btn admin-btn-primary w-full">
        {pending ? "Entrando…" : "Entrar"}
      </button>
      <FormMessage state={state} />
    </form>
  );
}
