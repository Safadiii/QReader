"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import "./kitchen.css";
import { PagerBar, RingHistory } from "./Pager";
import { reloadTo } from "@/lib/navigate";
import { tt, useLang, type Lang } from "@/lib/i18n";
import { OrderNumber } from "@/components/ui/OrderNumber";
import { useMe } from "@/lib/use-me";
import { QrSlip } from "./QrSlip";
import { TurkishPlate } from "@/components/mobile/TurkishPlate";
import { colorOf } from "@/components/mobile/colors";
import type { Order, Status } from "./types";

const POLL_MS = 2000;

type Delivery = {
  mode: string;
  car_plate: string | null;
  car_note: string | null;
  car_color: string | null;
  car_model: string | null;
  table_label: string | null;
  phone_order: boolean;
  customer_name: string;
  note: string;
  total_cents: number;
  subtotal_cents: number;
  discount_cents: number;
  discount_code: string | null;
  tip_cents: number;
  refunded_cents: number;
  phone: string | null;
  scheduled_for: string | null;
  accept_state: "accepted" | "awaiting" | "declined";
  lines: { name: string; qty: number }[];
};
type WaiterCall = { bill:boolean; branch_id: string | null; id: string; table_label: string; created_at: string; order_number: number | null };

const COLUMNS: { status: Status; tr: string; en: string; emptyTr: string; emptyEn: string }[] = [
  { status: "pending", tr: "Yeni", en: "New", emptyTr: "Yeni sipariş yok", emptyEn: "No new orders" },
  {
    status: "ready",
    tr: "Hazır",
    en: "Ready",
    emptyTr: "Teslim bekleyen yok",
    emptyEn: "Nothing waiting for pickup",
  },
];

const NEXT: Partial<Record<Status, { to: Status; tr: string; en: string }>> = {
  // No "preparing" step: a new order goes straight to ready. (An old order still marked preparing is shown as new.)
  pending: { to: "ready", tr: "Hazır", en: "Mark ready" },
  preparing: { to: "ready", tr: "Hazır", en: "Mark ready" },
  ready: { to: "collected", tr: "Teslim edildi", en: "Collected" },
};

/** Today's date as the backend writes it (YYYY-MM-DD), in this device's timezone. */
function today() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function minutesSince(iso: string, now: number, lang: Lang) {
  const tr = lang === "tr";
  const mins = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  if (mins < 1) return tr ? "şimdi" : "now";
  if (mins < 60) return tr ? `${mins} dk` : `${mins} min`;
  return tr ? `${Math.floor(mins / 60)} sa ${mins % 60} dk` : `${Math.floor(mins / 60)} h ${mins % 60} min`;
}

/** 95 -> "1m" (en) / "1 dk" (tr), 6060 -> "1h 41m" / "1 sa 41 dk". */
export function duration(seconds: number | null, lang: Lang = "en") {
  if (seconds === null) return "—";
  const u = { tr: ["sn", "dk", "sa"], en: ["s", "m", "h"], ar: [" ث", " د", " س"] }[lang];
  const gap = lang === "en" ? "" : " ";
  const mins = Math.round(seconds / 60);
  if (mins < 1) return `${Math.round(seconds)}${gap}${u[0].trim()}`;
  if (mins < 60) return `${mins}${gap}${u[1].trim()}`;
  return `${Math.floor(mins / 60)}${gap}${u[2].trim()} ${mins % 60}${gap}${u[1].trim()}`;
}

const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });

type Props = {
  /** Inside the dashboard: shows the day's numbers and drops the full-screen frame. */
  embedded?: boolean;
};

export function KitchenScreen({ embedded = false }: Props) {
  const { lang, t } = useLang();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [now, setNow] = useState(0);
  const [offline, setOffline] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
  const [branch, setBranch] = useState("");
  const [view, setView] = useState("");
  const numberRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const me = useMe();

  useEffect(() => {
    let live = true;
    fetch("/api/branches", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => {
        if (!live || !b) return;
        setBranches(b.branches);
        let pick = b.branches[0]?.id ?? "";
        try {
          const saved = localStorage.getItem("qr-branch");
          if (saved && b.branches.some((x: { id: string }) => x.id === saved)) pick = saved;
        } catch {
          /* fine */
        }
        setBranch(pick);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const [typed, setTyped] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [rewards, setRewards] = useState<string[]>([]);
  const [rewardName, setRewardName] = useState("");
  const [deliveries, setDeliveries] = useState<Record<string, Delivery>>({});
  const [slip, setSlip] = useState<{ order: Order; x: number; y: number } | null>(null);
  const [calls, setCalls] = useState<WaiterCall[]>([]);
  const lastCalls = useRef(0);

  const sequence = useRef(0);
  const applied = useRef(0);
  const refresh = useCallback(async () => {
    const requestId = ++sequence.current;
    try {
      const res = await fetch("/api/kitchen/orders", { cache: "no-store" });
      if (res.status === 401) reloadTo(`/login?next=${window.location.pathname}`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? tt("Siparişler yüklenemedi.", "Can't load orders."));
      if (requestId < applied.current) return;
      applied.current = requestId;
      setOrders(body.orders);
      setRewards(Array.isArray(body.rewards) ? body.rewards : []);
      setDeliveries(
        Object.fromEntries((Array.isArray(body.deliveries) ? body.deliveries : []).map((d: { order_id: string }) => [d.order_id, d])),
      );
      setOffline(null);
      // Tables asking for a waiter. A failure here is not worth an error banner.
      try {
        const w = await fetch("/api/kitchen/waiter", { cache: "no-store" });
        if (w.ok) {
          const items: WaiterCall[] = (await w.json()).items ?? [];
          setCalls(items);
          if (items.length > lastCalls.current) {
            try {
              navigator.vibrate?.(200);
            } catch {
              /* not everywhere */
            }
          }
          lastCalls.current = items.length;
        }
      } catch {
        /* keep the last list */
      }
    } catch (err) {
      if (requestId < applied.current) return;
      setOffline(
        err instanceof Error && err.message !== "Failed to fetch"
          ? err.message
          : tt("Sunucuya ulaşılamıyor. Yeniden deneniyor…", "Can't reach the server. Retrying…"),
      );
    }
    setNow(Date.now());
  }, []);

  useEffect(() => {
    void fetch("/api/kitchen/loyalty", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((p) => p?.enabled && setRewardName(p.reward_name))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const first = setTimeout(() => void refresh(), 0);
    const id = setInterval(() => void refresh(), POLL_MS);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [refresh]);

  const todays = (orders ?? []).filter((o) => o.order_date === today());
  const nextNumber =
    todays.reduce((max, o) => ((o.branch_id ?? "") === branch && o.order_number <= 1000 ? Math.max(max, o.order_number) : max), 0) + 1;
  const numberValue = typed ?? String(nextNumber);

  const addOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy("new");
    setNotice(null);
    try {
      const res = await fetch("/api/kitchen/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: Number(numberValue), branchId: branch || undefined }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setNotice(body.error ?? tt("Sipariş oluşturulamadı.", "Could not create the order."));
      else setTyped(null);
    } catch {
      setNotice(tt("Sunucuya ulaşılamıyor.", "Can't reach the server."));
    }
    await refresh();
    setBusy(null);
    numberRef.current?.focus();
  };

  const move = async (order: Order, status: Status) => {
    if (busy) return;
    setBusy(order.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/kitchen/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setNotice(body.error ?? tt("Sipariş güncellenemedi.", "Could not update the order."));
    } catch {
      setNotice(tt("Sunucuya ulaşılamıyor.", "Can't reach the server."));
    }
    await refresh();
    setBusy(null);
  };

  const giveReward = async (order: Order) => {
    if (busy) return;
    setBusy(order.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/kitchen/orders/${order.id}/redeem`, { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setNotice(body.error ?? tt("Ödül verilemedi.", "Could not give the reward."));
    } catch {
      setNotice(tt("Sunucuya ulaşılamıyor.", "Can't reach the server."));
    }
    await refresh();
    setBusy(null);
  };

  const ring = async (order: Order) => {
    if (busy) return;
    setBusy(order.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/kitchen/orders/${order.id}/ring`, { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setNotice(body.error ?? tt("Müşteri aranamadı.", "Could not ring the customer."));
    } catch {
      setNotice(tt("Sunucuya ulaşılamıyor.", "Can't reach the server."));
    }
    await refresh();
    setBusy(null);
  };

  const answer = async (order: Order, what: "accept" | "decline") => {
    if (busy) return;
    let reason = "";
    if (what === "decline") {
      const typed = window.prompt(
        t(`${order.order_number} numaralı sipariş neden reddediliyor? (müşteri görür, boş bırakabilirsiniz)`, `Why are you declining order ${order.order_number}? (the guest sees this; you can leave it empty)`),
        "",
      );
      if (typed === null) return;
      reason = typed;
    }
    setBusy(order.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/kitchen/orders/${order.id}/${what}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setNotice(body.error ?? tt("Sipariş güncellenemedi.", "Could not update the order."));
    } catch {
      setNotice(tt("Sunucuya ulaşılamıyor.", "Can't reach the server."));
    }
    await refresh();
    setBusy(null);
  };

  const waiterDone = async (id: string) => {
    setCalls((c) => c.filter((x) => x.id !== id));
    lastCalls.current = Math.max(0, lastCalls.current - 1);
    await fetch(`/api/kitchen/waiter/${id}`, { method: "POST" }).catch(() => {});
    await refresh();
  };

  const all = orders ?? [];
  const needle = query.trim().replace(/^#/, "");
  const matches = (o: Order) =>
    (needle === "" || String(o.order_number).includes(needle)) && (view === "" || o.branch_id === view);
  const visibleCalls = calls.filter(c => !view || c.branch_id === view);
  const branchName = (id: string | null) => branches.find((b) => b.id === id)?.name ?? null;

  const done = todays.filter((o) => (o.status === "collected" || o.status === "cancelled") && matches(o));

  const fmt = (cents: number) => `${cents % 100 === 0 ? cents / 100 : (cents / 100).toFixed(2)}`;

  const customerLine = (o: Order) => {
    if (o.status === "ready") {
      if (o.customer_coming_at) return { tone: "go", text: t("Müşteri yolda", "On the way"), at: o.customer_coming_at };
      if (o.customer_seen_at) return { tone: "seen", text: t("Müşteri gördü", "Saw it"), at: o.customer_seen_at };
      return { tone: "wait", text: t("Henüz görmedi", "Not seen yet"), at: null };
    }
    return {
      tone: o.scanned_at ? "seen" : "wait",
      text: o.scanned_at ? t("QR okutuldu", "QR scanned") : t("QR okutulmadı", "QR not scanned"),
      at: null,
    };
  };

  const actions = (o: Order) => {
    const next = NEXT[o.status];
    return (
      <div className="kd-actions">
        {deliveries[o.id]?.phone_order && (
          <div className="kd-items">
            <span>
              {t("Telefondan sipariş", "Phone order")}
              {deliveries[o.id].customer_name ? ` · ${deliveries[o.id].customer_name}` : ""}
            </span>
            <ul>
              {deliveries[o.id].lines.map((l, i) => (
                <li key={i}>
                  <b>{l.qty}×</b> {l.name}
                </li>
              ))}
            </ul>
            {deliveries[o.id].note && <small>“{deliveries[o.id].note}”</small>}
            {deliveries[o.id].total_cents > 0 && (
              <small className="kd-money">
                {fmt(deliveries[o.id].total_cents)}
                {deliveries[o.id].discount_cents > 0 &&
                  ` · ${t("indirim", "discount")} ${deliveries[o.id].discount_code ?? ""} −${fmt(deliveries[o.id].discount_cents)}`}
                {deliveries[o.id].tip_cents > 0 && ` · ${t("bahşiş", "tip")} ${fmt(deliveries[o.id].tip_cents)}`}
                {deliveries[o.id].refunded_cents > 0 && ` · ${t("iade", "refunded")} ${fmt(deliveries[o.id].refunded_cents)}`}
              </small>
            )}
            {deliveries[o.id].phone && (
              <small className="kd-money" dir="ltr">
                {deliveries[o.id].phone}
              </small>
            )}
          </div>
        )}
        {deliveries[o.id]?.scheduled_for && (
          <p className="kd-later">
            {t("Teslim saati", "Pickup")} <b>{clock(deliveries[o.id].scheduled_for ?? "")}</b>
          </p>
        )}
        {deliveries[o.id]?.accept_state === "awaiting" && (
          <p className="kd-awaiting">{t("Onayınızı bekliyor", "Waiting for your answer")}</p>
        )}
        {deliveries[o.id] && deliveries[o.id].mode !== "collect" && (
          <div className="kd-deliver" data-mode={deliveries[o.id].mode}>
            <span>{deliveries[o.id].mode === "car" ? t("Arabaya", "To the car") : t("Masaya", "To the table")}</span>
            {deliveries[o.id].mode === "car" && deliveries[o.id].car_plate ? (
              <TurkishPlate value={deliveries[o.id].car_plate ?? ""} size="sm" />
            ) : (
              <b>{deliveries[o.id].table_label}</b>
            )}
            {(deliveries[o.id].car_color || deliveries[o.id].car_model || deliveries[o.id].car_note) && (
              <small className="kd-car">
                {colorOf(deliveries[o.id].car_color) && (
                  <i style={{ background: colorOf(deliveries[o.id].car_color)?.hex }} aria-hidden />
                )}
                {[colorOf(deliveries[o.id].car_color)?.[lang === "tr" ? "tr" : "en"], deliveries[o.id].car_model, deliveries[o.id].car_note]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            )}
          </div>
        )}
        {rewards.includes(o.id) && (
          <button className="kd-reward" disabled={busy !== null} onClick={() => void giveReward(o)}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9C9 9 8 5.5 9.5 5S12 7.5 12 9zM12 9c3 0 4-3.5 2.5-4S12 7.5 12 9z" />
            </svg>
            {t(`${rewardName || "Ödül"} ver`, `Give ${rewardName || "reward"}`)}
          </button>
        )}
        {(o.status === "pending" || o.status === "preparing") && (
          <button
            className="qs-open"
            aria-label={t(`${o.order_number} numaralı siparişin QR kodunu göster`, `Show QR for order ${o.order_number}`)}
            title={t("QR fişini göster", "Show the QR slip")}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setSlip({ order: o, x: r.left + r.width / 2, y: r.top + r.height / 2 });
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z" />
            </svg>
          </button>
        )}
        {deliveries[o.id]?.accept_state === "awaiting" && (o.status === "pending" || o.status === "preparing") ? (
          <>
            <button className="kd-go" disabled={busy !== null} onClick={() => void answer(o, "accept")}>
              {t("Kabul et", "Accept")}
            </button>
            <button className="kd-ghost" disabled={busy !== null} onClick={() => void answer(o, "decline")}>
              {t("Reddet", "Decline")}
            </button>
          </>
        ) : (
          next && (
            <button className="kd-go" disabled={busy !== null} onClick={() => void move(o, next.to)}>
              {t(next.tr, next.en)}
            </button>
          )
        )}
        {o.status === "ready" && !o.customer_coming_at && (
          <button
            className="kd-ghost"
            disabled={busy !== null || o.scanned_at === null}
            title={o.scanned_at === null ? t("Müşteri QR kodu okutmadı", "The customer hasn't scanned the QR") : undefined}
            onClick={() => void ring(o)}
          >
            {t("Tekrar çal", "Ring again")}
          </button>
        )}
        {(o.status === "pending" || o.status === "preparing") && deliveries[o.id]?.accept_state !== "awaiting" && (
          <button
            className="kd-ghost"
            disabled={busy !== null}
            onClick={() => {
              if (window.confirm(t(`${o.order_number} numaralı sipariş iptal edilsin mi?`, `Cancel order ${o.order_number}?`)))
                void move(o, "cancelled");
            }}
          >
            {t("İptal", "Cancel")}
          </button>
        )}
      </div>
    );
  };

  const line = (o: Order) => {
    const c = customerLine(o);
    return (
      <p className="kd-line" data-tone={c.tone}>
        {c.text}
        {c.at && <span>{clock(c.at)}</span>}
      </p>
    );
  };

  return (
    <main className="kd-page" data-embedded={embedded}>
      <header className="kd-top">
        <div className="kd-headingRow">
          <div className="kd-heading">
            <h1 className="kd-title">{embedded ? t("Siparişler", "Orders") : t("Mutfak", "Kitchen")}</h1>
            {me?.store && <p className="kd-cafeName">{me.store}</p>}
          </div>

          {embedded && (
            <a className="kd-kitchenLink" href="/kitchen" target="_blank" rel="noreferrer">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
                <rect x="3" y="4" width="18" height="13" rx="2" />
                <path d="M12 17v4M8 21h8" />
              </svg>
              <span>{t("Mutfak ekranı", "Kitchen screen")}</span>
              <svg className="kd-externalIcon" viewBox="0 0 24 24" aria-hidden focusable="false">
                <path d="M13 5h6v6M19 5l-9 9" />
                <path d="M19 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h4" />
              </svg>
            </a>
          )}
        </div>

        <div className="kd-toolbar">
          <form className="kd-new" onSubmit={(e) => void addOrder(e)}>
            <div className="kd-field kd-numberField">
              <label className="kd-newLabel" htmlFor="kd-number">
                {t("Sipariş no", "Order no.")}
              </label>
              <input
                id="kd-number"
                ref={numberRef}
                autoFocus
                onFocus={(e) => e.currentTarget.select()}
                className="kd-input"
                type="number"
                inputMode="numeric"
                min={1}
                required
                value={numberValue}
                onChange={(e) => setTyped(e.target.value)}
              />
            </div>
            <button className="kd-add" type="submit" disabled={busy !== null || orders === null}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M12 5v14M5 12h14" />
              </svg>
              {t("Yeni sipariş", "New order")}
            </button>
          </form>

          {branches.length > 0 && (
            <label className="kd-branch kd-field">
              <span className="kd-newLabel">{t("Şube", "Branch")}</span>
              <select
                value={view}
                onChange={(e) => setView(e.target.value)}
                aria-label={t("Hangi şubenin siparişleri gösterilsin", "Which branch's orders to show")}
              >
                <option value="">{t("Tüm şubeler", "All branches")}</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </label>
          )}

          <div className="kd-field kd-searchField" role="search">
            <label className="kd-newLabel" htmlFor="kd-search">
              {t("Sipariş ara", "Search orders")}
            </label>
            <div className="kd-search">
              <svg viewBox="0 0 24 24" aria-hidden focusable="false">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
              <input
                id="kd-search"
                ref={searchInputRef}
                type="search"
                inputMode="numeric"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("Sipariş no ara", "Find order no.")}
              />
              {query !== "" && (
                <button
                  type="button"
                  className="kd-searchClear"
                  aria-label={t("Aramayı temizle", "Clear search")}
                  onClick={() => {
                    setQuery("");
                    searchInputRef.current?.focus();
                  }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden focusable="false">
                    <path d="m6 6 12 12M18 6 6 18" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {(offline || notice) && (
        <div className="kd-notice" role="status" data-kind={offline ? "offline" : "error"}>
          {offline ?? notice}
        </div>
      )}

      {visibleCalls.length > 0 && (
        <section className="kd-calls" aria-live="assertive">
          <h2>{t("Garson isteyen masalar", "Tables calling a waiter")}</h2>
          <ul>
            {visibleCalls.map((c) => (
              <li key={c.id}>
                <b>{t("Masa", "Table")} {c.table_label} · {c.bill?t("Hesap","Bill"):t("Garson","Waiter")} {c.branch_id && branchName(c.branch_id)}</b>
                <span>{minutesSince(c.created_at, now, lang)}</span>
                <button className="kd-go" onClick={() => void waiterDone(c.id)}>
                  {t("Gidildi", "Done")}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <PagerBar orders={orders} view={view} manager={embedded && (me?.role === "owner" || me?.role === "manager")} />
      <section className="kd-board">
        {COLUMNS.map((col) => {
          const list = all
            .filter((o) => (o.status === "preparing" ? "pending" : o.status) === col.status && matches(o))
            .sort((a, b) => a.created_at.localeCompare(b.created_at));
          return (
            <div key={col.status} className="kd-col" data-status={col.status}>
              <h2 className="kd-colTitle">
                <span>
                  <i className="kd-dot" aria-hidden />
                  {t(col.tr, col.en)}
                </span>
                <b>{list.length}</b>
              </h2>
              {orders !== null && list.length === 0 && (
                <p className="kd-empty">
                  {needle ? t(`“${needle}” bulunamadı`, `No match for “${needle}”`) : t(col.emptyTr, col.emptyEn)}
                </p>
              )}
              {list.map((o) => (
                <article key={o.id} className="kd-ticket" data-status={o.status}>
                  <OrderNumber value={o.order_number} status={o.status} size={84} />
                  <div className="kd-body">
                    <p className="kd-age">
                      {minutesSince(o.created_at, now, lang)}
                      {branchName(o.branch_id) && <span className="kd-chip">{branchName(o.branch_id)}</span>}
                    </p>
                    {line(o)}
                    <RingHistory order={o} now={now} />
                    {actions(o)}
                  </div>
                </article>
              ))}
            </div>
          );
        })}
        </section>

      {done.length > 0 && (
        <section className="kd-done">
          <h2 className="kd-doneTitle">
            {t("Bugün biten", "Finished today")} <b>{done.length}</b>
          </h2>
          <ul>
            {done.map((o) => (
              <li key={o.id} data-status={o.status}>
                <b>{o.order_number}</b>
                {o.status === "collected" ? t("Teslim edildi", "Collected") : t("İptal edildi", "Cancelled")}
                {o.completed_at && <span>{clock(o.completed_at)}</span>}
                {o.status === "collected" && <RingHistory order={o} now={now} />}
              </li>
            ))}
          </ul>
        </section>
      )}
      {slip && (
        <QrSlip
          orderId={slip.order.id}
          number={slip.order.order_number}
          store={me?.store ?? ""}
          printedAt={slip.order.created_at}
          origin={{ x: slip.x, y: slip.y }}
          onClose={() => setSlip(null)}
        />
      )}
    </main>
  );
}