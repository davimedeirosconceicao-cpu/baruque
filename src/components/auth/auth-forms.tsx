"use client";

import { signInWithPassword, signUp } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { useActionState } from "react";

function Feedback({ state }: { state: { error?: string; message?: string } | undefined }) {
  if (!state) return null;
  if (state.error)
    return (
      <p role="alert" className="rounded-lg bg-perigo/10 px-3 py-2 text-sm text-perigo">
        {state.error}
      </p>
    );
  if (state.message) return <p className="rounded-lg bg-sucesso/10 px-3 py-2 text-sm text-sucesso">{state.message}</p>;
  return null;
}

export function SignInForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signInWithPassword, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="proximo" value={next} />
      <Field label="E-mail" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Senha" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <Feedback state={state} />
      <Button type="submit" size="lg" disabled={pending} className="justify-center">
        {pending ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Seu nome" htmlFor="full_name">
        <Input id="full_name" name="full_name" autoComplete="name" required />
      </Field>
      <Field label="E-mail" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Senha" htmlFor="password" hint="Mínimo de 8 caracteres.">
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      <Feedback state={state} />
      <Button type="submit" size="lg" disabled={pending} className="justify-center">
        {pending ? "Criando conta…" : "Criar conta"}
      </Button>
    </form>
  );
}
