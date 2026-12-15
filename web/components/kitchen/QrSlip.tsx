"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Receipt, ReceiptPrinter } from "@/components/receipt/Receipt";
import { QrCode } from "@/components/display/QrCode";
import { useLang } from "@/lib/i18n";
import { isCustomerLanguage, type Language } from "@/lib/design";
import "@/components/display/display.css";
import "./qrslip.css";

type Props = {
  orderId: string;
  number: number;
  store: string;
  printedAt: string;
  /** Where on screen it opens from (the button that was pressed); it shrinks back there. */
  origin?: { x: number; y: number };
  onClose: () => void;
};

/** An order's QR on a slip, big enough to show across the counter. */
export function QrSlip({ orderId, number, store, printedAt, origin, onClose }: Props) {
  const { lang, t } = useLang();
  const stageRef = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const close = useCallback(() => {
    // No motion wanted: leave at once. Otherwise play the shrink, then leave.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) onClose();
    else {
      setClosing(true);
      setTimeout(onClose, 240); // as long as the shrink; a timer, so it can never hang
    }
  }, [onClose]);

  /* Open like an app on a Mac: grow out of the button that was pressed. */
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el || !origin) return;
    // The backdrop centres the window, and unlike the window it is never transformed.
    const r = (el.parentElement ?? el).getBoundingClientRect();
    el.style.setProperty("--dx", `${origin.x - (r.left + r.width / 2)}px`);
    el.style.setProperty("--dy", `${origin.y - (r.top + r.height / 2)}px`);
  }, [origin]);

  const [customerLanguage, setCustomerLanguage] = useState<Language | null>(null);
  const [languageError, setLanguageError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/kitchen/settings", { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error("Settings request failed");
        const settings = await res.json();
        if (!isCustomerLanguage(settings?.default_language)) throw new Error("Invalid customer language");
        if (!controller.signal.aborted) setCustomerLanguage(settings.default_language);
      })
      .catch(() => { if (!controller.signal.aborted) setLanguageError(true); });
    return () => controller.abort();
  }, []);

  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<"load" | "network" | null>(null);

  useEffect(() => {
    let stopped = false;
    fetch(`/api/kitchen/orders/${orderId}/qr`, { cache: "no-store" })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (stopped) return;
        if (!res.ok || typeof body.trackingUrl !== "string" || !body.trackingUrl) {
          setError("load");
          return;
        }
        setUrl(body.trackingUrl);
      })
      .catch(() => {
        if (!stopped) setError("network");
      });
    return () => {
      stopped = true;
    };
  }, [orderId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  const customerText = (tr: string, en: string) => customerLanguage === "tr" ? tr : en;
  const message = error === "network"
    ? customerText("Sunucuya ulaşılamıyor.", "Can't reach the server.")
    : error === "load"
      ? customerText("QR yüklenemedi.", "Can't load the QR.")
      : customerText("Yükleniyor…", "Loading…");

  return (
    <div lang={lang} className="qs-back" data-closing={closing} role="dialog" aria-modal="true" aria-label={t(`Sipariş ${number} QR`, `Order ${number} QR`)} onClick={close}>
      <div
        ref={stageRef}
        className="qs-stage"
        data-closing={closing}
        onClick={(e) => e.stopPropagation()}
      >
        <ReceiptPrinter>
          {customerLanguage === null ? (
            <div className="qs-wait" role="status">
              {languageError
                ? t("Müşteri dili yüklenemedi.", "Could not load customer language.", "تعذّر تحميل لغة العملاء.")
                : t("Yükleniyor…", "Loading…", "جارٍ التحميل…")}
            </div>
          ) : (
          <Receipt language={customerLanguage} store={store} number={number} when={new Date(printedAt)}>
            <div className="qd-qrBox">
              {url ? (
                <QrCode value={url} language={customerLanguage} />
              ) : (
                <div className="qs-wait">{message}</div>
              )}
            </div>
            <div className="qd-prompt">
              {customerText("Okutun, siparişiniz hazır olunca haber verelim", "Scan and we'll buzz you when it's ready")}
            </div>
          </Receipt>
          )}
        </ReceiptPrinter>
        <button className="qs-close" onClick={close}>
          {t("Kapat", "Close")}
        </button>
      </div>
    </div>
  );
}
