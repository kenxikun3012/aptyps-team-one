import Link from "next/link";
import { CreateDiscussionGroup } from "@/components/create-discussion-group";
export default function NewGroupPage() { return <main className="min-h-screen bg-[#f7f3ef] px-5 py-10 text-[#142d4e] sm:px-10"><div className="mx-auto max-w-2xl"><Link href="/groups" className="text-sm font-semibold text-[#d77b5d]">← Discussion groups</Link><h1 className="mt-8 text-4xl font-bold tracking-tight">Create a discussion group</h1><p className="mt-2 text-slate-600">Bring together people with a shared interest.</p><CreateDiscussionGroup /></div></main>; }
