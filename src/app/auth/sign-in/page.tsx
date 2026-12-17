import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default function SignInPage() {
  return <main className="grid min-h-screen place-items-center bg-[#e8f1f7] px-6 py-12"><section className="w-full max-w-md rounded-[2rem] bg-white p-8 shadow-xl shadow-[#142d4e]/10 sm:p-10"><Link href="/" className="text-sm font-bold text-[#d77b5d] underline-offset-4 transition hover:underline">← Back to Atu Hlun</Link><h1 className="mt-10 text-3xl font-bold tracking-tight text-[#142d4e]">Welcome back</h1><p className="mt-3 leading-7 text-slate-600">Continue your journey with your Atu Hlun community.</p><AuthForm mode="sign-in" /></section></main>;
}
