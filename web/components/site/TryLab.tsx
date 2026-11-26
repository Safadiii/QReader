"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { Reveal } from "./hooks";
import { useSite } from "./LangContext";
import { Phone } from "./Phone";
import { PhoneFrame } from "./PhoneFrame";
import { useDemoOrder } from "./useDemoOrder";

type Made = { id: string; num: number; shop: string };

/** Try before buying: take an order, scan the receipt (really, with your own phone), mark it ready, hear it ring. */
export function TryLab() {
  const { t, lang } = useSite();
  const L = t.lab;
  const [shop, setShop] = useState("");
  const [order, setOrder] = useState<Made | null>(null);
  const [busy, setBusy] = useState(false);
  const [simOpen, setSimOpen] = useState(false);
  const [qr, setQr] = useState("");
  const [url, setUrl] = useState("");
  const state = useDemoOrder(order?.id ?? null, { every: 1000 });
  const live = typeof state === "object" && state !== null ? state : null;
  const ready = !!live?.ready;
  const linked = simOpen || !!live?.seen;
  const name = order?.shop ?? (shop.trim() || L.shopDefault);

  useEffect(() => {
    if (!order) return;
    const u = `${window.location.origin}/try/phone/${order.id}?l=${lang}`;
    setUrl(u);
    QRCode.toDataURL(u, { margin: 0, width: 360, color: { dark: "#14110e", light: "#f3efe8" } }).then(setQr, () => setQr(""));
  }, [order, lang]);

  async function create() {
    setBusy(true);
    try {
      const r = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shop: shop.trim() || L.shopDefault }),
      });
      if (r.ok) {
        setOrder(await r.json());
        setSimOpen(false);
      }
    } finally {
      setBusy(false);
    }
  }

  async function setReady(v: boolean) {
    if (!order) return;
    await fetch(`/api/demo/${order.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ready: v }),
    });
  }

  return (
    <div className="mk-lab">
      <div className="mk-lab-steps">
        <Reveal className="mk-lab-card" >
          <header><b>{L.s1}</b><h3>{L.s1h}</h3></header>
          <label className="mk-field">
            <span>{L.shop}</span>
            <input value={shop} placeholder={L.shopDefault} onChange={(e) => setShop(e.target.value.slice(0, 24))} maxLength={24} />
          </label>
          <button className="mk-pill" onClick={create} disabled={busy}>
            {order ? L.again : L.create}
          </button>
        </Reveal>

        <div className="mk-lab-card" data-off={!order}>
          <header><b>{L.s2}</b><h3>{L.s2h}</h3>{linked && <em className="mk-linked">✓ {L.linked}</em>}</header>
          {order ? (
            <div className="mk-slip">
              <div className="mk-slip-top">
                <b>{name}</b>
                <small>{L.receiptNo}</small>
                <strong>{order.num}</strong>
              </div>
              {qr ? <img src={qr} alt="QR" /> : <div className="mk-slip-qr-ph" />}
              <small className="mk-slip-url">{L.scanMe}</small>
            </div>
          ) : (
            <p className="mk-lab-idle">{L.idle}</p>
          )}
          {order && (
            <>
              <p className="mk-hint">{L.scanHint}</p>
              <a className="mk-url" href={url} target="_blank" rel="noreferrer">{url.replace(/^https?:\/\//, "")}</a>
              {!simOpen && (
                <button className="mk-pill mk-pill-ghost" onClick={() => setSimOpen(true)}>
                  {L.openHere}
                </button>
              )}
            </>
          )}
        </div>

        <div className="mk-lab-card" data-off={!order}>
          <header><b>{L.s3}</b><h3>{L.s3h}</h3></header>
          {ready ? (
            <>
              <p className="mk-done">{L.done}</p>
              <div className="mk-cta mk-cta-l">
                <button className="mk-pill mk-pill-ghost" onClick={() => setReady(false)}>{L.undo}</button>
                <Link href="/signup?plan=free&next=/dashboard" className="mk-pill">{L.cta}</Link>
              </div>
            </>
          ) : (
            <>
              <button className="mk-pill mk-ready-btn" disabled={!order} onClick={() => setReady(true)}>
                {L.markReady}
              </button>
              <p className="mk-hint">{L.soundHint}</p>
            </>
          )}
        </div>
      </div>

      <div className="mk-lab-phone">
        <p className="mk-label">{L.phoneTitle}</p>
        <Phone className="mk-float">
          {order && simOpen ? (
            <PhoneFrame src={`/try/phone/${order.id}?l=${lang}`} title={L.phoneTitle} />
          ) : (
            <div className="mk-cam" data-live={!!order}>
              <div className="mk-cam-frame"><i /><i /><i /><i /><u /></div>
              <p>{order ? L.scanMe : L.idle}</p>
            </div>
          )}
        </Phone>
        <Link href="/track/preview" target="_blank" className="mk-link">{L.real} <span aria-hidden>›</span></Link>
      </div>
    </div>
  );
}
