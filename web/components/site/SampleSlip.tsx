"use client";

import { Receipt, ReceiptPrinter } from "@/components/receipt/Receipt";
import { QrCode } from "@/components/display/QrCode";
import { demoDesign } from "@/components/track/TrackView";
import { designStyle } from "@/lib/design";
import "@/components/track/track.css";
import "@/components/display/display.css";

/** The slip the till prints (number + QR), drawn with the real receipt component. */
export function SampleSlip({ lang }: { lang: "tr" | "en" }) {
  return (
    <main className="qt-stage" style={designStyle(demoDesign("Element Coffee", lang))}>
      <ReceiptPrinter>
        <Receipt store="Element Coffee" number={1042} when={new Date()}>
          <hr className="rc-rule" />
          <div className="qd-qrBox">
            <div className="qd-qrWrap">
              <QrCode value="https://qreader.app/t/demo" />
            </div>
          </div>
          <div className="qt-statusAlt">{lang === "tr" ? "Siparişini takip etmek için okut" : "Scan to follow your order"}</div>
        </Receipt>
      </ReceiptPrinter>
    </main>
  );
}
