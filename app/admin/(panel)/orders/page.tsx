import type { Metadata } from "next";
import { getAdminDict } from "@/lib/admin/lang";
import { Suspense } from "react";
import { Orders } from "@/components/admin/Orders";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminDict()).nav.orders };
}

export default function OrdersPage() {
  return (
    <Suspense>
      <Orders />
    </Suspense>
  );
}
