import type { Metadata } from "next";
import { getAdminDict } from "@/lib/admin/lang";
import { Settings } from "@/components/admin/Settings";
import { getSession } from "@/lib/admin/auth";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminDict()).nav.settings };
}

export default async function SettingsPage() {
  const session = await getSession();
  return <Settings email={session?.email ?? ""} />;
}
