"use client";

import { useState } from "react";
import { QrCode } from "@/components/display/QrCode";

type Demo = { id: string; number: number; trackingUrl: string };

const primary = {
  padding: "13px 20px",
  fontSize: 16,
  fontWeight: 600,
  color: "#fff",
  background: "var(--brand)",
  border: 0,
  borderRadius: 10,
  cursor: "pointer",
} as const;

/** A sample order with a QR code that always works, for App Review and for trying alocup out. */
export function DemoView() {
  const [demo, setDemo] = useState<Demo | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function call(url: string) {
    setBusy(true);
    setNote("");
    try {
      const res = await fetch(url, { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setNote(body.error ?? "Something went wrong. Try again.");
      return res.ok ? body : null;
    } catch {
      setNote("Something went wrong. Try again.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function create() {
    const body = await call("/api/demo");
    if (body) setDemo(body);
  }

  async function ready() {
    if (!demo) return;
    const body = await call(`/api/demo/${demo.id}/ready`);
    if (body) setNote("Marked ready. The phone that scanned the QR rings now.");
  }

  return (
    <main style={{ maxWidth: 420, margin: "0 auto", padding: "32px 20px", color: "var(--ink)" }}>
      <h1 style={{ fontSize: 26, marginBottom: 8, color: "var(--brand)" }}>alocup demo order</h1>
      <p style={{ lineHeight: 1.5, color: "var(--muted)" }}>
        Press the button for a sample order. Scan its QR code with the alocup app (Scan code) or the iPhone camera,
        allow notifications, then press &quot;Mark ready&quot; here. The phone rings.
      </p>
      <button onClick={create} disabled={busy} style={{ ...primary, marginTop: 12 }}>
        {demo ? "New sample order" : "Create sample order"}
      </button>
      {demo && (
        <section style={{ marginTop: 24 }}>
          <p style={{ fontWeight: 600 }}>Order #{demo.number}</p>
          <div style={{ background: "#fff", padding: 16, width: 260, borderRadius: 12, border: "1px solid var(--line)" }}>
            <QrCode value={demo.trackingUrl} />
          </div>
          <p style={{ fontSize: 12, wordBreak: "break-all", color: "var(--muted)" }}>{demo.trackingUrl}</p>
          <button onClick={ready} disabled={busy} style={{ ...primary, background: "var(--ready)" }}>
            Mark ready
          </button>
        </section>
      )}
      {note && <p role="status" style={{ marginTop: 16 }}>{note}</p>}
    </main>
  );
}
