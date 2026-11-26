"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import "./queue.css";

type Info = { store_name: string; name: string; mode: "cashier" | "queue" | "whatsapp"; whatsapp_number: string | null };

const KEY = (token: string) => `qr-queue-${token}`;

/** The branch's reception QR lands here. Take a queue number (or message on WhatsApp), then follow the order. */
export function QueueJoin({ token }: { token: string }) {
  const router = useRouter();
  const [info, setInfo] = useState<Info | null>(null);
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tr = typeof navigator !== "undefined" ? navigator.language.toLowerCase().startsWith("tr") : true;
  const say = (a: string, b: string) => (tr ? a : b);

  useEffect(() => {
    // Already took a number on this phone: go back to it instead of taking another.
    try {
      const mine = localStorage.getItem(KEY(token));
      if (mine) {
        window.location.replace(new URL(`/track/${encodeURIComponent(mine)}`, window.location.origin).toString());
        return;
      }
    } catch {
      /* private mode: carry on */
    }
    let live = true;
    fetch(`/api/queue/${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (r) => {
        if (!live) return;
        if (!r.ok) return setBad(true);
        setInfo(await r.json());
      })
      .catch(() => live && setBad(true));
    return () => {
      live = false;
    };
  }, [token]);

  const take = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`/api/queue/${encodeURIComponent(token)}`, { method: "POST" });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(body.error ?? say("Numara alınamadı.", "Could not take a number."));
      try {
        localStorage.setItem(KEY(token), body.token);
      } catch {
        /* fine */
      }
      router.push(`/track/${encodeURIComponent(body.token)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : say("Numara alınamadı.", "Could not take a number."));
      setBusy(false);
    }
  };

  if (bad)
    return (
      <main className="qj-page">
        <section className="qj-card">
          <h1>{say("Bu bağlantı artık geçerli değil", "This link is no longer valid")}</h1>
          <p>{say("Kasadaki güncel QR kodu okutun.", "Scan the current QR code at the counter.")}</p>
        </section>
      </main>
    );
  if (!info) return <main className="qj-page" aria-busy />;

  const wa = info.whatsapp_number
    ? `https://wa.me/${info.whatsapp_number}?text=${encodeURIComponent(say(`Merhaba, ${info.name} için sipariş vermek istiyorum.`, `Hi, I'd like to order at ${info.name}.`))}`
    : null;

  return (
    <main className="qj-page">
      <section className="qj-card">
        <small>{info.store_name}</small>
        <h1>{info.name}</h1>
        {info.mode === "queue" && (
          <>
            <p>{say("Sıra numaranı al, istediğin yere otur. Siparişin hazır olunca telefonun çalar.", "Take your number and sit anywhere. Your phone rings when your order is ready.")}</p>
            <button className="qj-btn" onClick={() => void take()} disabled={busy}>
              {busy ? say("Numara alınıyor…", "Taking your number…") : say("Sıra numarası al", "Get my number")}
            </button>
          </>
        )}
        {info.mode === "whatsapp" && wa && (
          <>
            <p>{say("Siparişini WhatsApp'tan yaz. Hazır olunca sana bağlantıyı göndeririz.", "Message your order on WhatsApp. We'll send you a link when it's ready.")}</p>
            <a className="qj-btn" href={wa} target="_blank" rel="noreferrer">
              {say("WhatsApp'tan yaz", "Message on WhatsApp")}
            </a>
          </>
        )}
        {info.mode === "cashier" && (
          <p>{say("Bu şubede siparişini kasada verirsin. Fişindeki QR kodu okutarak siparişini takip et.", "Order at the counter here. Scan the QR code on your receipt to follow your order.")}</p>
        )}
        {error && <p className="qj-error" role="alert">{error}</p>}
      </section>
    </main>
  );
}
