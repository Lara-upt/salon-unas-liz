// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import { LoginForm } from "./login-form";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const next = (await searchParams).next;
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold text-rose-700">Panel de Uñas Liz</h1>
      <LoginForm next={typeof next === "string" ? next : "/panel"} />
    </main>
  );
}
