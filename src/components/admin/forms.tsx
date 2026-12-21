"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useRef, useState } from "react";
import type { FormState } from "@/lib/admin/form";
import { cn } from "@/lib/cn";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

const FormStateContext = createContext<{ state: FormState; pending: boolean }>({ state: null, pending: false });

/**
 * Form bound to a server action with useActionState. Shows the result
 * message and exposes field errors to <FieldError name="..."/>.
 *
 * Submits through onSubmit (not the `action` prop) so React does not reset
 * the fields after a failed validation: the user keeps what they typed.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  id,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  id?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => formAction(formData));
  };
  return (
    <FormStateContext.Provider value={{ state, pending }}>
      <form ref={ref} id={id} onSubmit={onSubmit} className={className} noValidate>
        {children}
        <FormMessage state={state} />
      </form>
    </FormStateContext.Provider>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (!state) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={cn(
        "mt-4 rounded-lg px-3 py-2 text-sm",
        state.ok ? "bg-success-600/10 text-success-600" : "bg-danger-600/10 text-danger-600",
      )}
    >
      {state.message}
    </p>
  );
}

export function FieldError({ name }: { name: string }) {
  const { state } = useContext(FormStateContext);
  const message = state?.errors?.[name];
  if (!message) return null;
  return <p className="field-error">{message}</p>;
}

export function SubmitButton({
  children,
  variant = "primary",
  className,
  name,
  value,
}: {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "danger";
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useContext(FormStateContext);
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={cn(
        "admin-btn",
        variant === "primary" && "admin-btn-primary",
        variant === "secondary" && "admin-btn-secondary",
        variant === "danger" && "admin-btn-danger",
        className,
      )}
    >
      {pending ? "Guardando…" : children}
    </button>
  );
}

/** Two-step destructive button: first click asks, second click submits. */
export function ConfirmSubmit({ children, confirmLabel = "¿Seguro? Pulsa de nuevo" }: { children: React.ReactNode; confirmLabel?: string }) {
  const [armed, setArmed] = useState(false);
  const { pending } = useContext(FormStateContext);
  useEffect(() => {
    if (!armed) return;
    const id = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(id);
  }, [armed]);
  if (!armed) {
    return (
      <button type="button" className="admin-btn admin-btn-danger-ghost" onClick={() => setArmed(true)}>
        {children}
      </button>
    );
  }
  return (
    <button type="submit" disabled={pending} className="admin-btn admin-btn-danger">
      {pending ? "…" : confirmLabel}
    </button>
  );
}
