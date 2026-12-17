import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/auth/sign-in");
  return <main className="min-h-screen bg-[#fbfcfd] px-6 py-12"><div className="mx-auto max-w-6xl"><p className="text-sm font-bold uppercase tracking-[.18em] text-[#d77b5d]">Your HerIdea space</p><h1 className="mt-4 text-4xl font-bold text-[#142d4e]">Hello, {session.user.name || "there"} 👋</h1><p className="mt-4 max-w-xl text-lg leading-8 text-slate-600">Your profile is ready. Next, tell us about the skills you already have and what you want to grow.</p><div className="mt-10 grid gap-5 md:grid-cols-3"><article className="rounded-3xl bg-[#e8f1f7] p-6"><p className="text-3xl">✦</p><h2 className="mt-8 text-xl font-bold text-[#142d4e]">Complete your profile</h2><p className="mt-2 text-slate-600">Add your skills, language and goals.</p></article><article className="rounded-3xl bg-[#f5eee9] p-6"><p className="text-3xl">📚</p><h2 className="mt-8 text-xl font-bold text-[#142d4e]">Explore the Academy</h2><p className="mt-2 text-slate-600">Find practical, professional-led learning.</p></article><article className="rounded-3xl bg-[#eef5ec] p-6"><p className="text-3xl">🤝</p><h2 className="mt-8 text-xl font-bold text-[#142d4e]">Meet your community</h2><p className="mt-2 text-slate-600">Connect, share and grow together.</p></article></div></div></main>;
}
