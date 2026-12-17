import Landing from "@/components/atu/landing";
import Dashboard from "@/components/atu/dashboard";
import { sections } from "@/components/atu/copy";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string | string[] }>;
}) {
  const { preview } = await searchParams;
  const screen = preview === "lesson" || preview === "profile" ? preview : sections.find(id => id === preview);
  return screen ? <Dashboard initial={screen} /> : <Landing />;
}
