import type { Metadata } from "next";
import { getAdminDict } from "@/lib/admin/lang";
import { Settings } from "@/components/admin/Settings";
import { getAdmin } from "@/lib/admin/auth";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminDict()).nav.settings };
}

export default async function SettingsPage() {
  const admin = await getAdmin();
  return <Settings email={admin?.email ?? ""} />;
}
