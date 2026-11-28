"use client";

import "./forms.css";
import { useLang } from "@/lib/i18n";
import { SUPPORT } from "@/lib/site";
import { SetupGuide } from "./SetupGuide";


/** Where an owner gets unstuck: the launch checklist, the assistant, and a person. */
export function HelpView() {
  const { t } = useLang();
  const wa = SUPPORT.whatsapp.replace(/\D/g, "");
  return (
    <main className="fm-page">
      <h1 className="fm-title">{t("Kurulum ve yardım", "Setup & help", "الإعداد والمساعدة")}</h1>
      <p className="fm-sub">{t("Takıldığın yerde buradan başla.", "Start here when you're stuck.")}</p>

      <SetupGuide mode="page" />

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
          <a className="fm-ghost hp-btn" href={`mailto:${SUPPORT.email}?subject=alocup`}>{SUPPORT.email}</a>
        </div>
      </section>
    </main>
  );
}
