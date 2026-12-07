import type { Metadata } from "next";
import { getAdminDict } from "@/lib/admin/lang";
import { Customers } from "@/components/admin/Customers";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminDict()).nav.customers };
}

export default function CustomersPage() {
  return <Customers />;
}
