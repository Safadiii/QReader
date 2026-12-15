"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchDisplayData, simulateScan, type DisplayOrder } from "@/lib/display-source";
import { Receipt, ReceiptPrinter } from "@/components/receipt/Receipt";
import { QrCode } from "./QrCode";
import type { Language } from "@/lib/design";
import type { Lang } from "@/lib/i18n";
import "./display.css";

type Phase = "idle" | "scanned" | "leaving";

type Settings = {
  storeName: string;
  /** Show the "Simulate scan" button (always on in development). */
  demo: boolean;
  /** Scan by itself every few seconds: handy for showing the animation. */
  auto: boolean;
};

const SCANNED_HOLD_MS = 3600;
const LEAVE_MS = 1000;
const AUTO_SCAN_MS = 5200;
const POLL_MS = 2000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function readSettings(): Settings {
  const q = new URLSearchParams(window.location.search);
  return {
    storeName: q.get("store")?.trim() || "Element Coffee",
    demo: q.has("demo") || process.env.NODE_ENV === "development",
    auto: q.has("auto"),
  };
}

type DisplayProps = {
  /** When opened from a screen link: its token, and the store's name. */
  token?: string;
  storeName?: string;
  /** Legacy prop: the initial data response is now authoritative. */
  language?: Lang;
  /** Legacy prop: no separate settings polling is needed. */
  settingsUrl?: string;
};

const COPY = {
  tr: {
    scanned: "Tarandı",
    prompt: "Okutun, siparişiniz hazır olunca haber verelim",
    offline: "Bağlantı bekleniyor",
    waiting: "Sıradaki sipariş bekleniyor",
    demo: "Taramayı simüle et (S)",
  },
  en: {
    scanned: "Scanned",
    prompt: "Scan and we'll buzz you when it's ready",
    offline: "Can't reach the server. Retrying…",
    waiting: "Waiting for the next order",
    demo: "Simulate scan (S)",
  },
} satisfies Record<Language, Record<string, string>>;

/** Both signed-in and public displays use the saved customer language. */
export function DisplayScreen(props: DisplayProps = {}) {
  return <DisplayContent key={props.token ?? "staff"} {...props} />;
}

function DisplayContent({ token, storeName: linkStoreName }: DisplayProps) {
  const busyRef = useRef(false);

  const [settings, setSettings] = useState<Settings | null>(null);
  const [order, setOrder] = useState<DisplayOrder | null>(null);
  const [printedAt, setPrintedAt] = useState<Date | null>(null);
  const [offline, setOffline] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [language, setLanguage] = useState<Language | null>(null);
  const [startupError, setStartupError] = useState<string | null>(null);
  const languageRef = useRef<Language | null>(null);

  /* Read the URL. Browser-only, so it runs after mount. */
  useEffect(() => {
    // A timer, not an animation frame: frames pause while the tab is hidden.
    const id = setTimeout(() => setSettings({ ...readSettings(), ...(linkStoreName ? { storeName: linkStoreName } : {}) }), 0);
    return () => clearTimeout(id);
  }, [linkStoreName]);

  const showOrder = useCallback((next: DisplayOrder | null) => {
    setOrder(next);
    setPrintedAt(next ? new Date() : null);
  }, []);

  const onScan = useCallback(async () => {
    if (busyRef.current || !order) return;
    busyRef.current = true;
    setPhase("scanned");
    await sleep(SCANNED_HOLD_MS);
    setPhase("leaving");
    await sleep(LEAVE_MS);
    // Back to waiting: the poll below brings in the cashier's next order.
    showOrder(null);
    setPhase("idle");
    busyRef.current = false;
  }, [order, showOrder]);

  /* While idle, ask the backend which order to show and whether it was scanned. */
  useEffect(() => {
    if (!settings || phase !== "idle") return;
    let cancelled = false;
    let inFlight = false;
    const tick = async () => {
      if (inFlight) return;
      inFlight = true;
      let latest: DisplayOrder | null;
      try {
        const data = await fetchDisplayData(token, languageRef.current === null);
        if (cancelled) return;
        latest = data.order;
        if (languageRef.current === null) {
          if (data.default_language === null) throw new Error("Missing or invalid default_language");
          languageRef.current = data.default_language;
          setLanguage(data.default_language);
          setStartupError(null);
        }
      } catch (error) {
        if (!cancelled) {
          setOffline(true);
          if (languageRef.current === null) {
            setStartupError(error instanceof Error ? error.message : "Request failed");
          }
        }
        return;
      } finally {
        inFlight = false;
      }
      if (cancelled || busyRef.current) return;
      setOffline(false);
      if (latest && !latest.scanned) {
        if (latest.token !== order?.token) showOrder(latest);
      } else if (latest && latest.token === order?.token) {
        void onScan();
      } else if (order) {
        showOrder(null);
      }
    };
    void tick();
    const id = setInterval(() => void tick(), POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [settings, phase, order, onScan, token, showOrder]);

  /** Demo: hit the tracking endpoint like a phone would, then play the scan. */
  const demoScan = useCallback(async () => {
    if (busyRef.current || !order) return;
    await simulateScan(order.token).catch(() => undefined);
    void onScan();
  }, [order, onScan]);

  /* Demo controls: S or Space scans; ?auto scans on a timer. */
  useEffect(() => {
    if (!settings?.demo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "s" || e.key === "S" || e.key === " ") {
        e.preventDefault();
        void demoScan();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settings?.demo, demoScan]);

  useEffect(() => {
    if (!settings?.auto || phase !== "idle" || !order) return;
    const id = setTimeout(() => void demoScan(), AUTO_SCAN_MS);
    return () => clearTimeout(id);
  }, [settings?.auto, phase, order, demoScan]);

  const storeName = settings?.storeName ?? "";

  if (language === null) {
    return (
      <main className="qd-stage" data-empty={true} aria-busy="true">
        {startupError && (
          <div className="qd-waiting" role="status" lang="en">
            <div className="qd-waitingTitle">Could not load customer language ({startupError}). Retrying…</div>
          </div>
        )}
      </main>
    );
  }
  const copy = COPY[language];

  return (
    <main className="qd-stage" lang={language} dir="ltr" data-phase={phase} data-empty={!order}>
      <ReceiptPrinter fill>
        {order && (
          <Receipt
            key={order.token}
            store={storeName}
            language={language}
            number={order.orderNumber}
            when={printedAt}
            leaving={phase === "leaving"}
            phase={phase}
          >
            <div className="qd-qrBox">
              <div className="qd-qrWrap" data-hidden={phase !== "idle"} aria-hidden={phase !== "idle"}>
                <QrCode value={order.trackingUrl} language={language} />
              </div>
              <div className="qd-done" data-on={phase !== "idle"} aria-live="polite" aria-hidden={phase === "idle"}>
                <svg className="qd-check" viewBox="0 0 52 52" aria-hidden>
                  <circle cx="26" cy="26" r="24" />
                  <path d="M15.5 26.5l7.2 7.2 13.8-14.4" />
                </svg>
                <div className="qd-doneTitle">{copy.scanned}</div>
              </div>
            </div>

            <div className="qd-prompt">{copy.prompt}</div>
          </Receipt>
        )}
      </ReceiptPrinter>

      {settings && !order && (
        <div className="qd-waiting" aria-live="polite">
          <div className="qd-waitingTitle">{offline ? copy.offline : copy.waiting}</div>
        </div>
      )}

      {settings?.demo && (
        <button className="qd-demo" onClick={() => void demoScan()} disabled={phase !== "idle" || !order}>
          {copy.demo}
        </button>
      )}
    </main>
  );
}
