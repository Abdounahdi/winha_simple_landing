import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Shell } from "@/components/admin/Shell";
import { getAdmin } from "@/lib/admin/auth";
import { DEMO_COOKIE } from "@/lib/admin/data";

// Second line of defence after the proxy: every panel page checks the signed-in admin itself.
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  // signed in but not on the admin list: sign out instead of bouncing between pages
  if (!admin) redirect("/admin/logout");

  const demo = (await cookies()).get(DEMO_COOKIE)?.value === "1";
  return (
    <Shell user={{ name: admin.name, email: admin.email }} demo={demo}>
      {children}
    </Shell>
  );
}
