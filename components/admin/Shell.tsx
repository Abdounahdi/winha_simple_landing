"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logout } from "@/app/admin/login/actions";
import { getNewOrdersCount, subscribe, setDataSource } from "@/lib/admin/data";
import { initials } from "@/lib/admin/format";
import { fill } from "@/lib/admin/i18n";
import { images } from "@/lib/images";
import { LangSwitch, useT } from "./I18n";
import { AIcon, type AdminIconName } from "./icons";
import { ToastProvider } from "./Toast";
import styles from "./Shell.module.scss";

const NAV: { href: string; key: "dashboard" | "orders" | "customers" | "product" | "translations" | "settings"; icon: AdminIconName }[] = [
  { href: "/admin", key: "dashboard", icon: "dashboard" },
  { href: "/admin/orders", key: "orders", icon: "orders" },
  { href: "/admin/customers", key: "customers", icon: "customers" },
  { href: "/admin/product", key: "product", icon: "product" },
  { href: "/admin/translations", key: "translations", icon: "translate" },
  { href: "/admin/settings", key: "settings", icon: "settings" },
];

const COLLAPSE_KEY = "winha-admin-collapsed";

export function Shell({ user, demo: initialDemo, children }: { user: { name: string; email: string }; demo: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useT();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);
  const [badge, setBadge] = useState<number | null>(null);
  const [demo, setDemo] = useState(initialDemo);
  // Point the data functions at the right source before any page loads (pages load in effects).
  setDataSource(demo);

  const toggleDemo = () => {
    setDataSource(!demo, true);
    setDemo(!demo);
  };
  const menuRef = useRef<HTMLDivElement>(null);

  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  const current = NAV.find((n) => active(n.href));

  // Remember the collapsed sidebar between visits.
  useEffect(() => {
    setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
  }, []);
  const toggleCollapsed = () => {
    setCollapsed((c) => {
      localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      return !c;
    });
  };

  // New-orders badge, kept in sync when an order is confirmed.
  useEffect(() => {
    let live = true;
    const update = () =>
      getNewOrdersCount()
        .then((n) => live && setBadge(n))
        .catch(() => {});
    update();
    const unsubscribe = subscribe(update);
    return () => {
      live = false;
      unsubscribe();
    };
  }, [demo]);

  // Close the mobile drawer and user menu when the page changes.
  useEffect(() => {
    setDrawer(false);
    setMenu(false);
  }, [pathname]);

  // Escape closes whatever is open; the page behind the drawer doesn't scroll.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawer(false);
        setMenu(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
  }, [drawer]);

  // Click outside closes the user menu.
  useEffect(() => {
    if (!menu) return;
    const onDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [menu]);

  return (
    <ToastProvider>
      <div className={styles.app} data-collapsed={collapsed || undefined}>
        <a href="#main" className={styles.skip}>
          {t.common.skip}
        </a>

        <aside className={styles.sidebar} data-open={drawer || undefined} aria-label={t.nav.label}>
          <div className={styles.brand}>
            {/* collapsed: the logo is the way back to the full sidebar */}
            {collapsed ? (
              <button type="button" className={styles.logoBtn} onClick={toggleCollapsed} aria-label={t.nav.expand} data-tip={t.nav.expand}>
                <Image src={images.logo} alt="" width={40} height={40} className={styles.logo} />
              </button>
            ) : (
              <Image src={images.logo} alt="" width={40} height={40} className={styles.logo} />
            )}
            <span className={styles.brandText}>
              <b>Winha</b>
              <small>{t.common.backoffice}</small>
            </span>
            {!collapsed && (
              <button type="button" className={styles.collapseBtn} onClick={toggleCollapsed} aria-label={t.nav.collapse} title={t.nav.collapse}>
                <AIcon name="collapse" />
              </button>
            )}
            <button type="button" className={styles.drawerClose} onClick={() => setDrawer(false)} aria-label={t.nav.closeMenu}>
              <AIcon name="close" />
            </button>
          </div>

          <nav className={styles.nav}>
            <ul>
              {NAV.map((item) => {
                const isActive = active(item.href);
                const count = item.href === "/admin/orders" ? badge : null;
                return (
                  <li key={item.href}>
                    <Link href={item.href} className={styles.navLink} aria-current={isActive ? "page" : undefined} data-tip={t.nav[item.key]}>
                      <AIcon name={item.icon} className={styles.navIcon} />
                      <span className={styles.navLabel}>{t.nav[item.key]}</span>
                      {count ? (
                        <span className={styles.count} aria-label={fill(t.nav.newCount, { n: count })}>
                          {count > 99 ? "99+" : count}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className={styles.sideFoot}>
            <a href="/" target="_blank" rel="noreferrer" className={styles.navLink} data-tip={t.nav.viewSite}>
              <AIcon name="external" className={styles.navIcon} />
              <span className={styles.navLabel}>{t.nav.viewSite}</span>
            </a>
          </div>
        </aside>

        <div className={styles.backdrop} data-open={drawer || undefined} onClick={() => setDrawer(false)} aria-hidden="true" />

        <div className={styles.main}>
          <header className={styles.topbar}>
            <button type="button" className={styles.menuBtn} onClick={() => setDrawer(true)} aria-label={t.nav.openMenu} aria-expanded={drawer}>
              <AIcon name="menu" />
            </button>
            <p className={styles.crumb}>{current ? t.nav[current.key] : t.common.backoffice}</p>

            <button type="button" className={styles.demoBtn} onClick={toggleDemo} aria-pressed={demo} title={t.common.demo}>
              <AIcon name="sparkle" />
              <span className={styles.demoLabel}>{t.common.demoShort}</span>
              <span className={styles.demoSwitch} aria-hidden="true" />
            </button>
            <LangSwitch className={styles.lang} />

            <div className={styles.user} ref={menuRef}>
              <button type="button" className={styles.userBtn} onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-haspopup="menu">
                <span className={styles.avatar}>{initials(user.name)}</span>
                <span className={styles.userName}>{user.name}</span>
                <AIcon name="chevron" className={styles.chev} />
              </button>
              <div className={styles.menu} data-open={menu || undefined} role="menu">
                <div className={styles.menuHead}>
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>
                <Link href="/admin/settings" role="menuitem" className={styles.menuItem}>
                  <AIcon name="settings" />
                  {t.nav.settings}
                </Link>
                <form action={logout}>
                  <button type="submit" role="menuitem" className={styles.menuItem}>
                    <AIcon name="logout" />
                    {t.nav.signOut}
                  </button>
                </form>
              </div>
            </div>
          </header>


          {/* keyed by page and data source: switching demo on/off reloads the page's data */}
          <main id="main" key={`${pathname}-${demo}`} className={styles.content}>
            {demo && (
              <div className={styles.demoBanner} role="status">
                <AIcon name="sparkle" />
                <p>
                  <strong>{t.common.demo}</strong> · {t.common.demoBanner}
                </p>
                <button type="button" onClick={toggleDemo}>
                  {t.common.demoOff}
                </button>
              </div>
            )}
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
