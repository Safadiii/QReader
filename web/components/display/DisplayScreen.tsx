"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchDisplayData, simulateScan, type DisplayOrder } from "@/lib/display-source";
import { Receipt, ReceiptPrinter } from "@/components/receipt/Receipt";
import { QrCode } from "./QrCode";
import { isLang, useLang, type Lang } from "@/lib/i18n";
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
const LANGUAGE_POLL_MS = 10000;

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
  /** Saved venue language, resolved by the server for token-based screen links. */
  language?: Lang;
  /** Optional token-authorized URL returning { default_language } for live updates. */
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
  ar: {
    scanned: "تم المسح",
    prompt: "امسح الرمز وسنخبرك عندما يجهز طلبك",
    offline: "تعذّر الوصول إلى الخادم. نعيد المحاولة…",
    waiting: "بانتظار الطلب التالي",
    demo: "محاكاة المسح (S)",
  },
} satisfies Record<Lang, Record<string, string>>;

/** Public screens use their own venue language, not an unrelated staff cookie. */
export function DisplayScreen(props: DisplayProps = {}) {
  if (props.token || props.language) {
    return <DisplayContent {...props} fallbackLanguage={props.language ?? "tr"} />;
  }
  return <StaffDisplayScreen {...props} />;
}

function StaffDisplayScreen(props: DisplayProps) {
  const { lang } = useLang();
  return <DisplayContent {...props} fallbackLanguage={lang} />;
}

function DisplayContent({
  token,
  storeName: linkStoreName,
  language: initialLanguage,
  settingsUrl,
  fallbackLanguage,
}: DisplayProps & { fallbackLanguage: Lang }) {
  const busyRef = useRef(false);

  const [settings, setSettings] = useState<Settings | null>(null);
  const [order, setOrder] = useState<DisplayOrder | null>(null);
  const [printedAt, setPrintedAt] = useState<Date | null>(null);
  const [offline, setOffline] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [venueLanguage, setVenueLanguage] = useState<{ endpoint: string; lang: Lang } | null>(null);
  const languageEndpoint = settingsUrl ?? (token ? null : "/api/kitchen/settings");
  const [dataLanguage, setDataLanguage] = useState<{ token: string | undefined; lang: Lang } | null>(null);
  const polledLanguage = dataLanguage && dataLanguage.token === token ? dataLanguage.lang : null;
  const language = polledLanguage
    ?? (venueLanguage?.endpoint === languageEndpoint ? venueLanguage.lang : null)
    ?? initialLanguage ?? fallbackLanguage;
  const copy = COPY[language];

  // Backward compatibility: if the data response doesn't include the language,
  // use an explicit token-authorized endpoint or the authenticated staff endpoint.
  // Stop this extra polling once the data endpoint provides the venue language.
  useEffect(() => {
    if (!languageEndpoint || polledLanguage !== null) return;
    let cancelled = false;
    let inFlight = false;
    const controller = new AbortController();
    const refreshLanguage = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const res = await fetch(languageEndpoint, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) return;
        const body = await res.json();
        if (!cancelled && isLang(body?.default_language)) {
          setVenueLanguage({ endpoint: languageEndpoint, lang: body.default_language });
        }
      } catch {
        // Keep the last known language if the display is temporarily offline.
      } finally {
        inFlight = false;
      }
    };
    void refreshLanguage();
    const id = setInterval(() => void refreshLanguage(), LANGUAGE_POLL_MS);
    return () => {
      cancelled = true;
      controller.abort();
      clearInterval(id);
    };
  }, [languageEndpoint, polledLanguage]);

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
        const data = await fetchDisplayData(token);
        if (cancelled) return;
        latest = data.order;
        if (data.default_language !== null) {
          const lang = data.default_language;
          setDataLanguage((previous) => previous && previous.token === token && previous.lang === lang
            ? previous : { token, lang });
        }
      } catch {
        if (!cancelled) setOffline(true);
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

  return (
    <main className="qd-stage" lang={language} dir={language === "ar" ? "rtl" : "ltr"} data-phase={phase} data-empty={!order}>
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
