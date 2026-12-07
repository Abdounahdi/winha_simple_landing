import { redirect } from "next/navigation";
import { Shell } from "@/components/admin/Shell";
import { getSession } from "@/lib/admin/auth";

// Second line of defence after the proxy: every panel page checks the session itself.
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  return <Shell user={{ name: session.name, email: session.email }}>{children}</Shell>;
}
