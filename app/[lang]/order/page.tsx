import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { OrderExperience } from "@/components/order/OrderExperience";
import { isLocale, locales } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/server";
import { site } from "@/lib/site";
import { getStoreInfo } from "@/lib/supabase/public";

// Price and availability come from the database; refresh them at most every minute.
export const revalidate = 60;

type Params = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = (await getDictionary(lang)).order;
  const path = site.orderPath;

  return {
    title: { absolute: t.metaTitle },
    description: t.metaDescription,
    alternates: {
      canonical: `/${lang}${path}`,
      languages: { ...Object.fromEntries(locales.map((l) => [l, `/${l}${path}`])), "x-default": `/en${path}` },
    },
    openGraph: { url: `/${lang}${path}`, title: t.metaTitle, description: t.metaDescription },
  };
}

export default async function OrderPage({ params }: Params) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = await getDictionary(lang);
  const store = await getStoreInfo();

  return (
    <>
      <Header t={t.nav} lang={lang} subpath={site.orderPath} />
      <main className="page">
        <OrderExperience t={t.order} lang={lang} store={store} />
      </main>
      <Footer t={t.footer} navLinks={t.nav.links} lang={lang} home={`/${lang}`} />
    </>
  );
}
