import type { Metadata } from "next";
import { getAdminDict } from "@/lib/admin/lang";
import { Product } from "@/components/admin/Product";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminDict()).nav.product };
}

export default function ProductPage() {
  return <Product />;
}
