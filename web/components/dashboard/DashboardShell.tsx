"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import "./dashboard.css";
import { reloadTo } from "@/lib/navigate";
import { setLanguage, useLang, type Lang } from "@/lib/i18n";
import { ROLE_LABEL, atLeast, type Role } from "@/lib/roles";
import { useMe } from "@/lib/use-me";
import { AlocupMark } from "@/components/brand/AlocupMark";
import { AssistantPanel } from "./AssistantPanel";
import type { Order } from "@/components/kitchen/types";

/* Outline icons, one path each. */
const ICON: Record<string, string> = {
  "/dashboard": "M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-3-2-2 2-2-2-2 2-2-2zM9 7h6M9 11h6M9 15h4",
  "/dashboard/screens": "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 17v.01",
  "/dashboard/ordering": "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2M14 18h2v2M18 14h2v6",
  "/dashboard/menu": "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM9 8h6M9 12h6M9 16h3",
  "/dashboard/loyalty": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 10h6l-1 6h-4zM10 7.5v1M14 7.5v1",
  "/dashboard/page": "M12 21a9 9 0 0 1 0-18c5 0 9 3.6 9 8 0 3-2.5 4-5 4h-2a2 2 0 0 0-1 3.7c.6.6.2 2.3-1 2.3zM7.5 11v.01M10.5 7.5v.01M15 8v.01",
  "/dashboard/branches": "M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6M9 11h.01M15 11h.01",
  "/dashboard/team": "M9 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M21 21v-2a4 4 0 0 0-3-3.9",
  "/dashboard/analytics": "M3 13h4v7H3zM10 4h4v16h-4zM17 9h4v11h-4z",
  "/dashboard/settings": "M10.3 4.3a1.7 1.7 0 0 1 3.4 0 1.7 1.7 0 0 0 2.6 1.1 1.7 1.7 0 0 1 2.4 2.4 1.7 1.7 0 0 0 1.1 2.6 1.7 1.7 0 0 1 0 3.4 1.7 1.7 0 0 0-1.1 2.6 1.7 1.7 0 0 1-2.4 2.4 1.7 1.7 0 0 0-2.6 1.1 1.7 1.7 0 0 1-3.4 0 1.7 1.7 0 0 0-2.6-1.1 1.7 1.7 0 0 1-2.4-2.4 1.7 1.7 0 0 0-1.1-2.6 1.7 1.7 0 0 1 0-3.4 1.7 1.7 0 0 0 1.1-2.6 1.7 1.7 0 0 1 2.4-2.4 1.7 1.7 0 0 0 2.6-1.1zM9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0",
  "/dashboard/billing": "M3 7h18v10H3zM3 11h18M7 15h3",
  "/dashboard/help": "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 17v.01M12 13.5a1.5 1.5 0 0 1 1-1.4 2.6 2.6 0 1 0-3.4-3.2",
  "/dashboard/admin": "M12 3l8 3v6c0 4.5-3.4 8.4-8 9-4.6-.6-8-4.5-8-9V6zM9 12l2 2 4-4",
};

function Icon({ d }: { d: string }) {
  return (
    <svg className="ds-ico" viewBox="0 0 24 24" aria-hidden>
      <path d={d} />
    </svg>
  );
}

type Shift = { waiting: number; ready: number; today: number };

/** Live counts for the Orders badge; refreshed while the tab is visible. */
function useShift() {
  const [shift, setShift] = useState<Shift | null>(null);
  useEffect(() => {
    let stopped = false;
    const load = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/kitchen/orders", { cache: "no-store" });
        if (!res.ok) return;
        const { orders } = (await res.json()) as { orders: Order[] };
        const today = new Date().toLocaleDateString("en-CA");
        if (stopped) return;
        setShift({
          waiting: orders.filter((o) => o.status === "pending" || o.status === "preparing").length,
          ready: orders.filter((o) => o.status === "ready").length,
          today: orders.filter((o) => o.order_date === today).length,
        });
      } catch {}
    };
    void load();
    const id = setInterval(() => void load(), 8000);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, []);
  return shift;
}

/** Whether the signed-in person is on the alocup team. */
function useAdmin() {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    let stopped = false;
    fetch("/api/admin/check", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => !stopped && setAdmin(!!b?.admin))
      .catch(() => {});
    return () => {
      stopped = true;
    };
  }, []);
  return admin;
}

type Item = { href: string; tr: string; en: string; ar: string; min: Role };
type Group = { tr: string; en: string; ar: string; items: Item[] };

// Daily work first, then what guests get, then the café's setup, then the account.
const GROUPS: Group[] = [
  {
    tr: "Servis", en: "Service", ar: "الخدمة",
    items: [
      { href: "/dashboard", tr: "Siparişler", en: "Orders", ar: "الطلبات", min: "staff" },
      { href: "/dashboard/screens", tr: "Ekranlar", en: "Screens", ar: "الشاشات", min: "manager" },
    ],
  },
  {
    tr: "Misafir deneyimi", en: "Guest experience", ar: "تجربة الضيف",
    items: [
      { href: "/dashboard/ordering", tr: "Sipariş yolları", en: "Ordering", ar: "طرق الطلب", min: "manager" },
      { href: "/dashboard/menu", tr: "Dijital menü", en: "Digital menu", ar: "القائمة الرقمية", min: "manager" },
      { href: "/dashboard/loyalty", tr: "Sadakat kartı", en: "Loyalty card", ar: "بطاقة الولاء", min: "manager" },
      { href: "/dashboard/page", tr: "Misafir sayfası", en: "Guest page", ar: "صفحة الضيف", min: "manager" },
    ],
  },
  {
    tr: "Kafe", en: "Café", ar: "المقهى",
    items: [
      { href: "/dashboard/analytics", tr: "Analiz", en: "Analytics", ar: "التحليلات", min: "manager" },
      { href: "/dashboard/branches", tr: "Şubeler", en: "Branches", ar: "الفروع", min: "manager" },
      { href: "/dashboard/team", tr: "Ekip", en: "Team", ar: "الفريق", min: "manager" },
      { href: "/dashboard/settings", tr: "Ayarlar", en: "Settings", ar: "الإعدادات", min: "manager" },
    ],
  },
  {
    tr: "Hesap", en: "Account", ar: "الحساب",
    items: [
      { href: "/dashboard/billing", tr: "Plan ve fatura", en: "Plan & billing", ar: "الخطة والفوترة", min: "owner" },
      { href: "/dashboard/help", tr: "Kurulum ve yardım", en: "Setup & help", ar: "الإعداد والمساعدة", min: "staff" },
    ],
  },
];

const LANGS: { id: Lang; label: string; name: string }[] = [
  { id: "tr", label: "TR", name: "Türkçe" },
  { id: "en", label: "EN", name: "English" },
  { id: "ar", label: "ع", name: "العربية" },
];

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t, lang, rtl } = useLang();
  const me = useMe();
  const shift = useShift();
  const admin = useAdmin();
  const [menu, setMenu] = useState(false); // account menu
  const [drawer, setDrawer] = useState(false); // the nav on narrow screens
  const menuRef = useRef<HTMLDivElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  // Until we know who is signed in, show only what everyone may see.
  const role = me?.role ?? "staff";
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => atLeast(role, i.min)) })).filter((g) => g.items.length);
  if (admin)
    groups.push({ tr: "alocup ekibi", en: "alocup team", ar: "فريق alocup", items: [{ href: "/dashboard/admin", tr: "Kafeler ve planlar", en: "Cafés & plans", ar: "المقاهي والخطط", min: "staff" }] });
  const current = groups.flatMap((g) => g.items).find((i) => i.href === pathname);

  // Close the drawer when the page changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setDrawer(false);
  }

  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setDrawer(false);
      burger.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawer]);

  const link = (item: Item) => {
    const label = t(item.tr, item.en, item.ar);
    const waiting = item.href === "/dashboard" ? (shift?.waiting ?? 0) : 0;
    return (
      <li key={item.href}>
        <Link href={item.href} className="ds-link" aria-current={item.href === pathname ? "page" : undefined}>
          <Icon d={ICON[item.href]} />
          <span className="ds-label">{label}</span>
          {waiting > 0 && (
            <b className="ds-badge" aria-label={t(`${waiting} bekleyen`, `${waiting} waiting`)}>
              {waiting}
            </b>
          )}
        </Link>
      </li>
    );
  };

  return (
    <div className="ds-shell" dir={rtl ? "rtl" : "ltr"} lang={lang} data-drawer={drawer}>
      <header className="ds-bar">
        <button
          ref={burger}
          type="button"
          className="ds-burger"
          aria-expanded={drawer}
          aria-controls="ds-side"
          aria-label={drawer ? t("Menüyü kapat", "Close menu", "إغلاق القائمة") : t("Menü", "Menu", "القائمة")}
          onClick={() => setDrawer((v) => !v)}
        >
          <span aria-hidden />
        </button>
        <Link href="/dashboard" className="ds-barlogo" aria-label="alocup">
          <AlocupMark className="ds-mark" />
        </Link>
        <span className="ds-where">{current ? t(current.tr, current.en, current.ar) : ""}</span>
        {(shift?.waiting ?? 0) > 0 && (
          <Link href="/dashboard" className="ds-barbadge" aria-label={t(`${shift!.waiting} bekleyen`, `${shift!.waiting} waiting`)}>
            {shift!.waiting}
          </Link>
        )}
      </header>

      <div className="ds-scrim" onClick={() => setDrawer(false)} aria-hidden />

      <aside className="ds-side" id="ds-side">
        <Link href="/dashboard" className="ds-logo" aria-label="alocup">
          <AlocupMark className="ds-mark" />
        </Link>
        {me?.store && <p className="ds-store">{me.store}</p>}

        <nav className="ds-nav" aria-label={t("Panel", "Dashboard", "لوحة التحكم")}>
          {groups.map((g) => (
            <div key={g.en} className="ds-group">
              <p className="ds-gtitle">{t(g.tr, g.en, g.ar)}</p>
              <ul>{g.items.map(link)}</ul>
            </div>
          ))}
        </nav>

        {me && (
          <div className="ds-me" ref={menuRef}>
            <button
              className="ds-avatar"
              aria-haspopup="menu"
              aria-expanded={menu}
              aria-label={t("Hesap menüsü", "Account menu")}
              onClick={() => setMenu((v) => !v)}
            >
              <i>{initials(me.name)}</i>
              <span>
                <b>{me.name}</b>
                <small>{t(ROLE_LABEL[me.role].tr, ROLE_LABEL[me.role].en, ROLE_LABEL[me.role].ar)}</small>
              </span>
            </button>
            {menu && (
              <div className="ds-menu" role="menu">
                <b>{me.name}</b>
                <span>
                  {t(ROLE_LABEL[me.role].tr, ROLE_LABEL[me.role].en, ROLE_LABEL[me.role].ar)}
                  {me.store ? ` · ${me.store}` : ""}
                </span>
                <p className="ds-langtitle">{t("Panel dilim", "My dashboard language", "لغة لوحتي")}</p>
                <div className="ds-langs" role="group" aria-label={t("Panel dilim", "My dashboard language", "لغة لوحتي")}>
                  {LANGS.map((l) => (
                    <button key={l.id} type="button" role="menuitemradio" aria-checked={lang === l.id} lang={l.id} onClick={() => setLanguage(l.id, true)}>
                      {l.name}
                    </button>
                  ))}
                </div>
                <small className="ds-langnote">
                  {t("Sadece sizin için. Misafir dili Ayarlar'da.", "Just for you. The guest language is in Settings.", "لك أنت فقط. لغة الضيوف في الإعدادات.")}
                </small>
                <button
                  role="menuitem"
                  className="ds-signout"
                  onClick={() => void fetch("/api/auth/logout", { method: "POST" }).then(() => reloadTo("/login"))}
                >
                  {t("Çıkış yap", "Sign out")}
                </button>
              </div>
            )}
          </div>
        )}
      </aside>

      <div className="ds-main">{children}</div>
      {atLeast(role, "manager") && <AssistantPanel />}
    </div>
  );
}
