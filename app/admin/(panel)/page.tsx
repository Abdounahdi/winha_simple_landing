import type { Metadata } from "next";
import { getAdminDict } from "@/lib/admin/lang";
import { Dashboard } from "@/components/admin/Dashboard";
import { getAdmin } from "@/lib/admin/auth";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminDict()).nav.dashboard };
}

export default async function DashboardPage() {
  const admin = await getAdmin();
  return <Dashboard name={admin?.name.split(" ")[0] ?? ""} />;
}
