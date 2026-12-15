"use client";

import { useState } from "react";
import type { AlertSound, Language } from "@/lib/design";
import { previewSound } from "@/lib/ringer";
import { saveLanguage, useLang, type Lang } from "@/lib/i18n";
import { SaveBar } from "./SaveBar";
import { useSettings } from "./useSettings";
import "./forms.css";

// Language names stay in their own language so they are always recognisable.
const LANGUAGES: { value: Language; label: string }[] = [
  { value: "tr", label: "Türkçe" },
  { value: "en", label: "English" },
];

const STAFF_LANGUAGES: { value: Lang; label: string }[] = [
  { value: "tr", label: "Türkçe" },
  { value: "en", label: "English" },
  { value: "ar", label: "العربية" },
];

const SOUNDS: { value: AlertSound; label: string }[] = [
  { value: "pager", label: "Pager" },
  { value: "marimba", label: "Marimba" },
  { value: "crystal", label: "Crystal" },
  { value: "classic", label: "Classic" },
];

export function SettingsForm() {
  const { draft, change, save, error, busy, dirty, justSaved } = useSettings();
  const { lang, t } = useLang();
  const [staffLanguageBusy, setStaffLanguageBusy] = useState(false);
  const [staffLanguageError, setStaffLanguageError] = useState(false);

  const changeStaffLanguage = async (next: Lang) => {
    if (staffLanguageBusy || busy || next === lang) return;
    setStaffLanguageBusy(true);
    setStaffLanguageError(false);
    try {
      const res = await saveLanguage(next);
      if (!res.ok) throw new Error("Could not save staff language");
    } catch {
      setStaffLanguageError(true);
    } finally {
      setStaffLanguageBusy(false);
    }
  };

  return (
    <div className="fm-page">
      <h1 className="fm-title">{t("Ayarlar", "Settings")}</h1>

      <section className="fm-card">
        <h2>{t("Personel dili", "Staff language", "لغة الموظف")}</h2>
        <p className="fm-help">
          {t(
            "Yalnızca kendi hesabınızın arayüz dilini değiştirir. Seçiminiz hemen kaydedilir.",
            "Changes only your own account's interface language. Your selection is saved immediately.",
            "يغيّر لغة واجهة حسابك فقط. يتم حفظ اختيارك فوراً.",
          )}
        </p>
        <div className="fm-options">
          {STAFF_LANGUAGES.map((l) => (
            <button
              key={l.value}
              type="button"
              className="fm-option"
              aria-pressed={lang === l.value}
              disabled={staffLanguageBusy || busy}
              onClick={() => void changeStaffLanguage(l.value)}
            >
              {l.label}
            </button>
          ))}
        </div>
        {staffLanguageError && (
          <p className="fm-notice" role="alert">
            {t("Personel dili kaydedilemedi.", "Could not save staff language.", "تعذّر حفظ لغة الموظف.")}
          </p>
        )}
      </section>

      {!draft && error && <div className="fm-notice">{error}</div>}

      {draft && (
        <>
          <section className="fm-card">
            <h2>{t("Mekan", "Venue")}</h2>
            <label className="fm-field">
              <span>{t("Mekan adı", "Venue name")}</span>
              <input
                className="fm-input"
                maxLength={150}
                value={draft.name}
                onChange={(e) => change({ name: e.target.value })}
              />
            </label>
            <div className="fm-field">
              <span>{t("Müşteri ekranlarının dili", "Customer-facing language", "لغة شاشات العملاء")}</span>
              <p className="fm-help">
                {t(
                  "Misafir sayfaları, müşteri ekranları ve fişler için varsayılan dil. Kaydet düğmesiyle uygulanır.",
                  "Default language for guest pages, customer displays and receipts. Applies when you save.",
                  "اللغة الافتراضية لصفحات الضيوف وشاشات العملاء والإيصالات. تُطبّق عند الحفظ.",
                )}
              </p>
              <div className="fm-options">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.value}
                    type="button"
                    className="fm-option"
                    aria-pressed={draft.default_language === l.value}
                    onClick={() => change({ default_language: l.value })}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="fm-card">
            <h2>{t("Uyarı sesi", "Alert sound")}</h2>
            <p className="fm-help">
              {t(
                "Sipariş hazır olduğunda müşterinin telefonunda çalan ses. Dinlemek için birine dokunun.",
                "What rings on the customer's phone when their order is ready. Tap one to hear it.",
              )}
            </p>
            <div className="fm-options">
              {SOUNDS.map((s) => (
                <button
                  key={s.value}
                  className="fm-option"
                  aria-pressed={draft.alert_sound === s.value}
                  onClick={() => {
                    previewSound(s.value);
                    change({ alert_sound: s.value });
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </section>

          <section className="fm-card">
            <h2>{t("Uyarı metni", "Alert text")}</h2>
            <p className="fm-help">
              {t(
                "Sipariş hazır olduğunda müşterinin telefonunda görünür. Bizimkini kullanmak için boş bırakın. {number} ve {venue} kullanabilirsiniz.",
                "Shown on the customer's phone when the order is ready. Leave empty for ours. You can use {number} and {venue}.",
              )}
            </p>
            <div className="fm-grid2">
              <label className="fm-field">
                <span>{t("Başlık (Türkçe)", "Title (Turkish)")}</span>
                <input
                  className="fm-input"
                  maxLength={120}
                  placeholder="Hazır!"
                  value={draft.alert_title_tr ?? ""}
                  onChange={(e) => change({ alert_title_tr: e.target.value || null })}
                />
              </label>
              <label className="fm-field">
                <span>{t("Metin (Türkçe)", "Text (Turkish)")}</span>
                <input
                  className="fm-input"
                  maxLength={200}
                  placeholder="Sipariş {number} tezgahta"
                  value={draft.alert_text_tr ?? ""}
                  onChange={(e) => change({ alert_text_tr: e.target.value || null })}
                />
              </label>
              <label className="fm-field">
                <span>{t("Başlık (İngilizce)", "Title (English)")}</span>
                <input
                  className="fm-input"
                  maxLength={120}
                  placeholder="Ready!"
                  value={draft.alert_title_en ?? ""}
                  onChange={(e) => change({ alert_title_en: e.target.value || null })}
                />
              </label>
              <label className="fm-field">
                <span>{t("Metin (İngilizce)", "Text (English)")}</span>
                <input
                  className="fm-input"
                  maxLength={200}
                  placeholder="Order {number} is at the counter"
                  value={draft.alert_text_en ?? ""}
                  onChange={(e) => change({ alert_text_en: e.target.value || null })}
                />
              </label>
            </div>
          </section>

          <section className="fm-card">
            <h2>{t("Teslimden sonra puan", "Rating after pickup")}</h2>
            <label className="fm-check">
              <input
                type="checkbox"
                checked={draft.ask_rating}
                onChange={(e) => change({ ask_rating: e.target.checked })}
              />
              {t("Müşteriye nasıl geçtiğini sor", "Ask customers how it went")}
            </label>
            <label className="fm-field">
              <span>{t("Google yorum bağlantısı", "Google review link")}</span>
              <input
                className="fm-input"
                type="url"
                inputMode="url"
                placeholder="https://g.page/r/…/review"
                value={draft.google_review_url ?? ""}
                onChange={(e) => change({ google_review_url: e.target.value || null })}
              />
            </label>
            <p className="fm-help">
              {t(
                "Google bağlantısı her müşteriye aynı şekilde gösterilir; puana göre filtrelenmez (Google kuralı).",
                "The Google link is shown to every customer the same way, whatever their rating (Google's policy).",
                "يظهر رابط جوجل لكل عميل بالطريقة نفسها بغض النظر عن تقييمه (سياسة جوجل).",
              )}
            </p>
          </section>

          <SaveBar dirty={dirty} busy={busy || staffLanguageBusy} justSaved={justSaved} error={error} onSave={() => void save()} />
        </>
      )}
    </div>
  );
}