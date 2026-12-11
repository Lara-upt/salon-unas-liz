"use client";

import { useActionState, type ReactNode } from "react";
import type { FormState } from "@/app/panel/actions";

export function ActionForm({
  action,
  children,
  submit,
  className,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  children: ReactNode;
  submit: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className={className ?? "flex flex-col gap-3"}>
      {children}
      {state?.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{state.ok}</p>}
      <button className="btn" disabled={pending}>{pending ? "Guardando…" : submit}</button>
    </form>
  );
}
