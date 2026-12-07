import { redirect } from "next/navigation";
import { Shell } from "@/components/admin/Shell";
import { getAdmin } from "@/lib/admin/auth";

// Second line of defence after the proxy: every panel page checks the signed-in admin itself.
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  // signed in but not on the admin list: sign out instead of bouncing between pages
  if (!admin) redirect("/admin/logout");

  return <Shell user={{ name: admin.name, email: admin.email }}>{children}</Shell>;
}
