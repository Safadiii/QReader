import { useState, useEffect } from "react";
import { deviceSecret } from "@/lib/device";
type Inbox = {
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
export function ClubInbox({ token, tr }: { token: string; tr: boolean }) {
  const [data, set] = useState<Inbox>(),
    [date, change] = useState(""),
    [err, fail] = useState(false),
    [open, toggle] = useState(false);
  useEffect(() => {
    let active = true;
    send(token, {})
      .then((d) => {
        if (active) {
          set(d);
          change(d.birthday);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token]);
  if (!data) return null;
  async function update(body: object) {
    try {
      const d = await send(token, body);
      set(d);
      change(d.birthday);
      fail(false);
    } catch {
      fail(true);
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
            <button onClick={() => update({ consent: false })}>
              {tr ? "İzni iptal et" : "Unsubscribe & remove birthday"}
            </button>
          )}
          {err && (
            <p>
              {tr
                ? "Tarihi kontrol edin ve tekrar deneyin."
                : "Check the date and try again."}
            </p>
          )}
        </>
      )}
    </div>
  );
}
