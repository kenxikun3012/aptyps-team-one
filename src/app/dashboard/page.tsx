import Dashboard from "@/components/atu/dashboard";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/auth/sign-in");
  return <Dashboard member={{ id: session.user.id, name: session.user.name }} />;
}
