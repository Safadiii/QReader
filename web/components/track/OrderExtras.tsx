"use client";

import { useState } from "react";
import "./order-extras.css";

type Lang = "tr" | "en";
type Extras = {
  status: string;
  acceptState: "accepted" | "awaiting" | "declined";
  declineReason: string;
  scheduledFor: string | null;
  totalCents: number;
  refundedCents: number;
  currency: string;
  waiterTable: string | null;
};

const money = (cents: number, cur: string) => `${cents % 100 === 0 ? cents / 100 : (cents / 100).toFixed(2)} ${cur}`;
const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const T = {
  awaiting: { tr: "Kafe siparişinizi onaylıyor…", en: "The café is confirming your order…" },
  awaitingSub: { tr: "Onaylanınca burada görünür.", en: "You'll see it here as soon as they accept." },
  declined: { tr: "Kafe bu siparişi kabul edemedi.", en: "The café couldn't take this order." },
  pickup: { tr: "Teslim saati", en: "Pickup time" },
  refunded: { tr: "İade edildi", en: "Refunded" },
  refundNote: { tr: "Kafe parayı size kendisi geri öder.", en: "The café pays this back to you themselves." },
  waiter: { tr: "Garson çağır", en: "Call a waiter" },
  waiterSent: { tr: "Talep iletildi", en: "Request sent" },
  waiterFail: { tr: "Garson çağrılamadı.", en: "Couldn't call a waiter." },
};

/** What a phone order needs beyond its status: acceptance, pickup time, refunds, the waiter button. */
export function OrderExtras({ token, order, lang }: { token: string; order: Extras; lang: Lang }) {
  const x = (k: keyof typeof T) => T[k][lang];
  const [state, setState] = useState<"idle" | "busy" | "called" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const open = ["pending", "preparing", "ready"].includes(order.status);
  const showTime = order.scheduledFor && open;

  const call = async (bill=false) => {
    setState("busy");
    setMessage(null);
    try {
      const res = await fetch(`/api/track/${encodeURIComponent(token)}/waiter?bill=${bill}`, { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof body.detail === "string" ? body.detail : x("waiterFail"));
      setState("called");
      setTimeout(() => setState("idle"), 90_000);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : x("waiterFail"));
      setState("error");
    }
  };

  const any =
    order.acceptState !== "accepted" || showTime || order.refundedCents > 0 || (order.waiterTable && open);
  if (!any) return null;

  return (
    <section className="oe" aria-live="polite">
      {order.acceptState === "awaiting" && open && (
        <p className="oe-note" data-tone="wait">
          <b>{x("awaiting")}</b>
          <small>{x("awaitingSub")}</small>
        </p>
      )}
      {order.acceptState === "declined" && (
        <p className="oe-note" data-tone="bad">
          <b>{x("declined")}</b>
          {order.declineReason && <small>{order.declineReason}</small>}
        </p>
      )}
      {showTime && order.scheduledFor && (
        <p className="oe-note" data-tone="time">
          <b>
            {x("pickup")}: {clock(order.scheduledFor)}
          </b>
        </p>
      )}
      {order.refundedCents > 0 && (
        <p className="oe-note" data-tone="money">
          <b>
            {x("refunded")}: {money(order.refundedCents, order.currency)}
            {order.refundedCents < order.totalCents ? ` / ${money(order.totalCents, order.currency)}` : ""}
          </b>
          <small>{x("refundNote")}</small>
        </p>
      )}
      {order.waiterTable && open && order.acceptState !== "declined" && (
        <div className="oe-waiter">
          <button disabled={state === "busy" || state === "called"} data-called={state === "called"} onClick={() => void call()}>
            {state === "called" ? x("waiterSent") : x("waiter")} · {order.waiterTable}
          </button>
          {state!=="called" && <button disabled={state==="busy"} onClick={()=>void call(true)}>{lang==="tr"?"Hesap iste":"Request bill"}</button>}
          {message && <p role="alert">{message}</p>}
        </div>
      )}
    </section>
  );
}
