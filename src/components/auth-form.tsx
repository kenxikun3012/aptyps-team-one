"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth/client";

type Mode = "sign-in" | "sign-up";

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isSignUp = mode === "sign-up";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const result = isSignUp
      ? await authClient.signUp.email({ name, email, password })
      : await authClient.signIn.email({ email, password });
    setLoading(false);
    if (result.error) {
      setError(result.error.message ?? "Something went wrong. Please try again.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-4">
      {isSignUp && <label className="block text-sm font-semibold text-[#142d4e]">Name<input required value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-[#d77b5d]" placeholder="Thandar" /></label>}
      <label className="block text-sm font-semibold text-[#142d4e]">Email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-[#d77b5d]" placeholder="you@example.com" /></label>
      <label className="block text-sm font-semibold text-[#142d4e]">Password<input required minLength={8} type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-[#d77b5d]" placeholder="At least 8 characters" /></label>
      {error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <button disabled={loading} className="w-full rounded-full bg-[#142d4e] px-5 py-3.5 font-semibold text-white transition hover:bg-[#1c4777] active:scale-[.99] disabled:cursor-wait disabled:opacity-60">{loading ? "Please wait…" : isSignUp ? "Create my account" : "Sign in"}</button>
      <p className="text-center text-sm text-slate-500">{isSignUp ? "Already a member?" : "New to Atu Hlun?"} <Link href={isSignUp ? "/auth/sign-in" : "/auth/sign-up"} className="font-semibold text-[#d77b5d] underline-offset-4 transition hover:underline">{isSignUp ? "Sign in" : "Create an account"}</Link></p>
    </form>
  );
}
