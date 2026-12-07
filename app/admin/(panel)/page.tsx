import type { Metadata } from "next";
import { getAdminDict } from "@/lib/admin/lang";
import { Dashboard } from "@/components/admin/Dashboard";
import { getSession } from "@/lib/admin/auth";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminDict()).nav.dashboard };
}

export default async function DashboardPage() {
  const session = await getSession();
  return <Dashboard name={session?.name.split(" ")[0] ?? ""} />;
}
