import { sections } from "@/components/atu/copy";
import Dashboard from "@/components/atu/dashboard";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ bestie?: string | string[] }> }) {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/auth/sign-in");
  const { bestie } = await searchParams;
  const initial = bestie === "lesson" || bestie === "profile" ? bestie : sections.find(id => id === bestie);
  return <Dashboard initial={initial} member={{ id: session.user.id, name: session.user.name }} />;
}
