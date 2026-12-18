"use client";
import { useState, useEffect } from "react";
import { subscribeDevice } from "@/lib/webpush";
import {GoogleButton} from "./GoogleButton";
import { deviceSecret } from "@/lib/device";
type Inbox = {
  google:boolean;
  stamps: number;
  goal: number;
  store: string;
  code: string;
  sid: string;
  push: boolean;
  pushAvailable: boolean;
  approval: string;
  tier: number;
  points: number;
  credit: number;
  perks: { id: string; title: string }[];
  messages: string[];
  birthday: string;
  consent: boolean;
};
async function send(token: string, body: object) {
  const res = await fetch("/api/track/" + encodeURIComponent(token) + "/club", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ device: deviceSecret(), ...body }),
  });
  if (!res.ok) throw Error();
  return res.json() as Promise<Inbox>;
}
export function ClubInbox({
  token,
  tr,
  standalone = false,
}: {
  token: string;
  tr: boolean;
  standalone?: boolean;
}) {
  const [value, amount] = useState(""),
    [notice, report] = useState(""),
    [missing, notFound] = useState(false);
  const [data, set] = useState<Inbox>(),
    [date, change] = useState(""),
    [err, fail] = useState(false),
    [open, toggle] = useState(standalone);
  useEffect(() => {
    let active = true;
    send(token, { standalone, open: standalone })
      .then((d) => {
        if (active) {
          set(d);
          change(d.birthday);
        }
      })
      .catch(() => {
        if (active) notFound(true);
      });
    return () => {
      active = false;
    };
  }, [token, standalone]);
  useEffect(() => {
    if (!data?.approval) return;
    const id = setTimeout(
      () => set((s) => (s ? { ...s, approval: "" } : s)),
      120000,
    );
    return () => clearTimeout(id);
  }, [data?.approval]);
  if (!data)
    return standalone ? (
      <p>
        {missing
          ? tr
            ? "Kartınızın bulunduğu tarayıcıda açın."
            : "Open this in the browser holding your card."
          : "…"}
      </p>
    ) : null;
  async function update(body: object) {
    try {
      const d = await send(token, { standalone, ...body });
      set(d);
      change(d.birthday);
      fail(false);
    } catch {
      fail(true);
    }
  }
  async function push() {
    report("");
    try {
      const sub = await subscribeDevice();
      if (typeof sub === "string") throw Error();
      await update({
        subscription: {
          provider: "web_push",
          endpoint: sub.endpoint,
          p256dh: sub.keys?.p256dh,
          auth: sub.keys?.auth,
        },
      });
    } catch {
      report(
        tr
          ? "Bildirim iznini ve tarayıcı desteğini kontrol edin."
          : "Check notification permission and browser support.",
      );
    }
  }
  return (
    <div
      style={{
        background: "#dce9d9",
        borderRadius: 16,
        padding: 16,
        color: "#421d2c",
        lineHeight: 1.7,
        width: "100%",
        marginBlock: 12,
      }}
    >
      {standalone && (
        <div
          style={{
            borderBottom: "1px solid #263d3533",
            paddingBottom: 16,
            marginBottom: 14,
            color: "#263d35",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <h2 style={{ fontSize: 24, fontWeight: 800 }}>{data.store}</h2>
            <strong>
              {data.stamps} / {data.goal}
            </strong>
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 6,
              marginBlock: 18,
            }}
          >
            {Array.from({ length: data.goal }, (_, i) => (
              <span
                key={i}
                style={{
                  height: 32,
                  width: 32,
                  borderRadius: 20,
                  display: "grid",
                  placeItems: "center",
                  background: i < data.stamps ? "#263d35" : "#bbc9b8",
                  color: "#dbe2d5",
                }}
              >
                {i < data.stamps ? "✓" : "·"}
              </span>
            ))}
          </div>
          <b style={{ letterSpacing: 3 }}>{data.code}</b>
        </div>
      )}
      <b>
        ✦　
        {
          (tr ? ["Bronz", "Gümüş", "Altın"] : ["Bronze", "Silver", "Gold"])[
            data.tier
          ]
        }{" "}
        · {data.points} {tr ? "puan" : "pts"} · ₺
        {(data.credit / 100).toFixed(2)}
      </b>
      {standalone && data.google && <a href={"/api/club/"+data.sid+"/google"} style={{display:"block",marginBlock:14}}><GoogleButton tr={tr}/></a>}
      {data.credit > 0 && (
        <div style={{ paddingBlock: 8 }}>
          <label>
            {tr ? "Bakiyeden öde" : "Spend store credit"} · ₺{" "}
            <input
              aria-label="TRY"
              type="number"
              min=".01"
              step=".01"
              style={{ background: "white", width: 82, padding: 4 }}
              value={value}
              onChange={(e) => {
                amount(e.target.value);
                set({ ...data, approval: "" });
              }}
            />
          </label>
          <button
            style={{ padding: 6, textDecoration: "underline" }}
            disabled={!(+value > 0) || Math.round(+value * 100) > data.credit}
            onClick={() => update({ approve: Math.round(+value * 100) })}
          >
            {tr ? "Kod al" : "Get code"}
          </button>
          {data.approval && (
            <p style={{ fontWeight: 750 }}>
              {data.approval} · ₺{(+value).toFixed(2)} ·{" "}
              {tr ? "2 dakika, tek kullanım" : "Single use, 2 minutes"}
            </p>
          )}
        </div>
      )}
      {!standalone && (
        <a
          style={{ display: "block", textDecoration: "underline" }}
          href={"/club/" + data.sid}
        >
          {tr ? "Üyelik kartımı aç" : "Open my membership card"} ↗
        </a>
      )}
      {data.perks.map((p) => (
        <p key={p.id}>✦ {p.title}</p>
      ))}
      <button
        style={{ display: "block", textDecoration: "underline" }}
        onClick={() => {
          toggle(!open);
          if (!open) update({ open: true });
        }}
      >
        {tr ? "Mesajlar ve tercihler" : "Inbox & preferences"} (
        {data.messages.length}) {open ? "−" : "+"}
      </button>
      {open && (
        <>
          {data.messages
            .slice()
            .reverse()
            .map((m, i) => (
              <p
                style={{
                  overflowWrap: "anywhere",
                  background: "white",
                  borderRadius: 8,
                  padding: 8,
                  marginBlock: 6,
                }}
                key={i}
              >
                {m}
              </p>
            ))}
          <label>
            {tr
              ? "Doğum günü (isteğe bağlı, AA-GG)"
              : "Birthday (optional, MM-DD)"}{" "}
            <input
              style={{ background: "white", padding: 5, width: 80 }}
              placeholder="04-23"
              maxLength={5}
              value={date}
              onChange={(e) => change(e.target.value)}
            />
          </label>
          <button
            style={{
              display: "block",
              background: "#421d2c",
              color: "white",
              borderRadius: 10,
              padding: 8,
              marginBlock: 8,
            }}
            onClick={() =>
              update({ consent: true, birthday: date, open: true })
            }
          >
            {data.consent
              ? tr
                ? "Kaydet"
                : "Save birthday"
              : tr
                ? "Kampanya mesajlarına izin ver"
                : "Allow promotional inbox messages"}
          </button>
          {data.consent && (
            <div style={{ marginBlock: 10 }}>
              <button
                style={{ textDecoration: "underline" }}
                disabled={!data.pushAvailable && !data.push}
                onClick={() =>
                  data.push ? update({ disablePush: true }) : push()
                }
              >
                {data.push
                  ? tr
                    ? "Bildirimleri kapat"
                    : "Turn off push"
                  : data.pushAvailable
                    ? tr
                      ? "Kampanya bildirimlerini aç"
                      : "Enable campaign push"
                    : tr
                      ? "Bildirimler yapılandırılmadı"
                      : "Push is not configured"}
              </button>
              {notice && <p>{notice}</p>}
            </div>
          )}
          {data.consent && (
            <button onClick={() => update({ consent: false })}>
              {tr ? "İzni iptal et" : "Unsubscribe & remove birthday"}
            </button>
          )}
        </>
      )}
      {err && (
        <p role="alert">
          {tr
            ? "İşlem başarısız. Tekrar deneyin."
            : "Could not save. Try again."}
        </p>
      )}
    </div>
  );
}
