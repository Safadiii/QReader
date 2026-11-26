"use client";

import Link from "next/link";
import "./forms.css";
import { useLang } from "@/lib/i18n";
import { SUPPORT } from "@/lib/site";

const STEPS = [
  { href: "/dashboard/settings", tr: "Mekan adını ve dili ayarla", en: "Set the venue name and language" },
  { href: "/dashboard/page", tr: "Sipariş sayfasını tasarla, logonu yükle", en: "Design the order page and upload your logo" },
  { href: "/dashboard/extras", tr: "Menüyü ve sadakat kartını aç", en: "Turn on the menu and loyalty card" },
  { href: "/dashboard/branches", tr: "Birden fazla şuben varsa şubeleri ve kodlarını ekle", en: "If you have several locations, add your branches and codes" },
  { href: "/dashboard/team", tr: "Ekip arkadaşlarını ekle", en: "Add your team" },
  { href: "/dashboard/screens", tr: "QR afişini yazdır veya iPad/TV ekranını aç", en: "Print the QR poster or open the iPad/TV screen" },
  { href: "/dashboard", tr: "Deneme siparişi gir, Hazır'a bas, telefonunda çalsın", en: "Place a test order, press Ready, let your phone ring" },
];

/** Where an owner gets unstuck: the launch checklist, the assistant, and a person. */
export function HelpView() {
  const { t } = useLang();
  const wa = SUPPORT.whatsapp.replace(/\D/g, "");
  return (
    <main className="fm-page">
      <h1 className="fm-title">{t("Yardım", "Help")}</h1>
      <p className="fm-sub">{t("Takıldığın yerde buradan başla.", "Start here when you're stuck.")}</p>

      <section className="fm-card">
        <h2>{t("Yayına alma listesi", "Launch checklist")}</h2>
        <ol className="hp-steps">
          {STEPS.map((s, i) => (
            <li key={s.href}>
              <b>{i + 1}</b>
              <Link href={s.href}>{t(s.tr, s.en)}</Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="fm-card">
        <h2>{t("Yapay zekâ yardımcı", "AI assistant")}</h2>
        <p className="fm-help">{t("Kurulum, bağlantı ve yayına alma için soru sor. Hangi sayfada hangi düğmeye basacağını söyler.", "Ask about setup, connecting and launching. It tells you which page and button to use.")}</p>
        <div>
          <button className="fm-primary" onClick={() => window.dispatchEvent(new Event("qr-open-assistant"))}>{t("Yardımcıyı aç", "Open the assistant")}</button>
        </div>
      </section>

      <section className="fm-card">
        <h2>{t("Bir insanla konuş", "Talk to a person")}</h2>
        <p className="fm-help">
          {wa || SUPPORT.phone
            ? t("Bize WhatsApp'tan veya telefonla ulaşabilirsin.", "Reach us on WhatsApp or by phone.")
            : t("Destek numarası yakında burada olacak. O zamana kadar e-posta ile yazabilirsin.", "Our support number will appear here soon. Until then, email us.")}
        </p>
        <div className="hp-contact">
          {wa && <a className="fm-primary hp-btn" href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">WhatsApp</a>}
          {SUPPORT.phone && <a className="fm-ghost hp-btn" href={`tel:${SUPPORT.phone}`}>{SUPPORT.phone}</a>}
          <a className="fm-ghost hp-btn" href={`mailto:${SUPPORT.email}?subject=QReader`}>{SUPPORT.email}</a>
        </div>
      </section>
    </main>
  );
}
