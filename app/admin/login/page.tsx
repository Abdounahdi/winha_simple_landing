import type { Metadata } from "next";
import Image from "next/image";
import { LangSwitch } from "@/components/admin/I18n";
import { getAdminDict } from "@/lib/admin/lang";
import { images } from "@/lib/images";
import { LoginForm } from "./LoginForm";
import styles from "./login.module.scss";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminDict()).login.title };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const t = await getAdminDict();

  return (
    <main className={styles.page}>
      <LangSwitch className={styles.lang} />
      <div className={styles.card}>
        <Image className={styles.mascot} src={images.mascotTight} alt="" width={150} height={150} priority />
        <div className={styles.brand}>
          <Image src={images.logo} alt="" width={52} height={52} className={styles.logo} priority />
          <div>
            <p className={styles.wordmark}>
              Winha <span lang="ar">وينها!</span>
            </p>
            <p className={styles.sub}>{t.common.backoffice}</p>
          </div>
        </div>

        <h1 className={styles.title}>{t.login.welcome}</h1>
        <p className={styles.lead}>{t.login.lead}</p>

        <LoginForm next={next ?? ""} />
      </div>
      <p className={styles.foot}>شوف، ركّز، ألقاها!</p>
    </main>
  );
}
