"use client";

import { useActionState } from "react";
import { PasswordInput } from "@/components/password-input";
import { login } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="card flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="password">Contraseña</label>
        <PasswordInput id="password" name="password" className="input" autoComplete="current-password" autoFocus required />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button className="btn" disabled={pending}>{pending ? "Entrando…" : "Entrar"}</button>
    </form>
  );
}
