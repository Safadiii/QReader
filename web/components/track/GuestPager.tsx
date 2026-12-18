"use client";

import { useState } from "react";
import "./guest-pager.css";

type Queue = { status: string; ahead?: number | null; waLink?: string; waActive?: boolean };

export function GuestPager({ order, tr }: { order: Queue; tr: boolean }) {
  if (order.status === "ready" || (order.ahead == null && !order.waActive && !order.waLink)) return null;
  const near = order.ahead != null && order.ahead <= 1;
  return <div className="gp-wrap">
    {order.ahead != null && <div className="gp-queue" role="status" data-near={near}>
      <b>{order.ahead === 0 ? (tr ? "Sıradaki sizsiniz" : "You’re next") :
        tr ? "Önünüzde " + order.ahead + " kişi var" : order.ahead + " ahead of you"}</b>
      {near && <span>{tr ? "Sıranız yaklaştı. Lütfen yakında bekleyin." : "Almost your turn. Please stay nearby."}</span>}
    </div>}
    {order.waActive ? <p role="status">{tr ? "WhatsApp bildirimi açık" : "WhatsApp alert enabled"}</p> :
      order.waLink && <><a className="qt-button" href={order.waLink} target="_blank" rel="noreferrer">
        {tr ? "WhatsApp’tan haber ver" : "Notify me on WhatsApp"}</a>
        <small>{tr ? "Sadece bu sipariş için WhatsApp’ta açılan mesajı gönderin." : "Send the prefilled message for one alert on this order only."}</small></>}
  </div>;
}

export function PrivateNote({ token, tr, sent }: { token: string; tr: boolean; sent?: boolean }) {
  const [state, set] = useState("idle");
  if (sent || state === "sent") return <p role="status">{tr ? "Notunuz kafe yönetimine iletildi." : "Your note was shared with the café manager."}</p>;
  return <form className="gp-note" onSubmit={async e => {
    e.preventDefault();
    const message = String(new FormData(e.currentTarget).get("message")).trim();
    if (!message) return set("error");
    set("saving");
    try {
      const r = await fetch("/api/track/" + encodeURIComponent(token) + "/feedback", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message }),
      });
      set(r.ok ? "sent" : "error");
    } catch { set("error"); }
  }}>
    <label>{tr ? "Kafe yönetimine özel not" : "Private note to the café manager"}
      <textarea name="message" maxLength={500} required rows={3} placeholder={tr ? "Neyi daha iyi yapabiliriz?" : "How could we improve?"} />
    </label>
    <button className="qt-button" disabled={state === "saving"}>{tr ? "Notu gönder" : "Send private note"}</button>
    {state === "error" && <small role="alert">{tr ? "Not gönderilemedi. Tekrar deneyin." : "Couldn’t send. Please try again."}</small>}
  </form>;
}
