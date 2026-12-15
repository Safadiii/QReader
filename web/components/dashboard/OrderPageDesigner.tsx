"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  LINK_KINDS,
  THEMES,
  assetUrl,
  designColors,
  hasLowSharedColourContrast,
  type AssetKind,
  type Design,
  type ThemeName,
} from "@/lib/design";
import type { PreviewMessage } from "@/components/track/TrackView";
import { useLang } from "@/lib/i18n";
import { SaveBar } from "./SaveBar";
import { useSettings } from "./useSettings";
import "./forms.css";
import "./ai-designer.css";

type PreviewStatus = PreviewMessage["status"];

const STATUSES: { value: PreviewStatus; tr: string; en: string }[] = [
  { value: "preparing", tr: "Hazırlanıyor", en: "Preparing" },
  { value: "ready", tr: "Hazır", en: "Ready" },
  { value: "collected", tr: "Teslim", en: "Collected" },
];

/** Link names in the dashboard's own language (the guest page uses the venue language). */
const LINK_NAME: Record<string, [string, string, string]> = {
  menu: ["Menü", "Menu", "القائمة"],
  instagram: ["Instagram", "Instagram", "إنستغرام"],
  tiktok: ["TikTok", "TikTok", "تيك توك"],
  snapchat: ["Snapchat", "Snapchat", "سناب شات"],
  x: ["X", "X", "إكس"],
  website: ["Web sitesi", "Website", "الموقع الإلكتروني"],
  map: ["Harita", "Map", "الخريطة"],
};

const UPLOADS: {
  kind: AssetKind;
  tr: string;
  en: string;
  helpTr: string;
  helpEn: string;
  maxWidth: number;
  maxHeight: number;
  type: "image/png" | "image/jpeg";
}[] = [
  { kind: "logo", tr: "Logo", en: "Logo", helpTr: "Mekan adı yerine en üstte gösterilir. Şeffaf PNG en iyi sonucu verir.", helpEn: "Shown at the top instead of the venue name. A transparent PNG works best.", maxWidth: 512, maxHeight: 512, type: "image/png" },
  { kind: "background", tr: "Arka plan fotoğrafı", en: "Background photo", helpTr: "Dikey bir fotoğraf (1080×1920) en uygunudur. Yazılar okunsun diye karartılır.", helpEn: "Best as a portrait photo, 1080×1920. It is dimmed so text stays readable.", maxWidth: 1080, maxHeight: 1920, type: "image/jpeg" },
  { kind: "banner", tr: "Afiş", en: "Banner", helpTr: "Siparişin altında gösterilen fotoğraf veya kampanya, örn. 1080×1080.", helpEn: "A photo or offer under the order, e.g. 1080×1080.", maxWidth: 1080, maxHeight: 1080, type: "image/jpeg" },
];

/** Shrinks a photo in the browser so uploads stay small and fast on phones. */
async function shrink(file: File, maxWidth: number, maxHeight: number, type: string): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width, maxHeight / bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not read that image."))), type, 0.86),
  );
}

/** A small, decorative AI mark shared by the pending and completed states. */
function AiSparkles() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M10 2.5 12.2 8.8 18.5 11 12.2 13.2 10 19.5 7.8 13.2 1.5 11 7.8 8.8 10 2.5Z" />
      <path d="M19 2.5v5M16.5 5h5M19 16v5M16.5 18.5h5" />
    </svg>
  );
}

export function OrderPageDesigner() {
  const { t } = useLang();
  const { draft, change, save, setAsset, error, busy, dirty, justSaved } = useSettings();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState<PreviewStatus>("preparing");
  const [brief, setBrief] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNote, setAiNote] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [frameReady, setFrameReady] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  /* The preview page says when it is listening; then every edit is sent to it. */
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.source === frameRef.current?.contentWindow && e.data?.type === "qreader-preview-ready") setFrameReady((n) => n + 1);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (!frameReady || !draft) return;
    const message: PreviewMessage = { type: "qreader-preview", design: draft, status };
    frameRef.current?.contentWindow?.postMessage(message, window.location.origin);
  }, [frameReady, draft, status]);

  const upload = useCallback(
    async (item: (typeof UPLOADS)[number], file: File | undefined) => {
      if (!file) return;
      setUploadError(null);
      try {
        await setAsset(item.kind, await shrink(file, item.maxWidth, item.maxHeight, item.type));
      } catch {
        setUploadError(t("Bu görsel okunamadı. PNG veya JPEG kullanın.", "Couldn't read that image. Use a PNG or JPEG."));
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setAsset, t],
  );

  const setLink = (d: Design, kind: keyof Design["links"], value: string) => {
    const links = { ...d.links };
    if (value) links[kind] = value;
    else delete links[kind];
    change({ links });
  };

  const colors = draft ? designColors(draft) : null;

  /** Describe the venue, the AI proposes a look. It only fills the draft: you see it in the preview and press Save. */
  const design = async () => {
    setAiBusy(true);
    setAiNote(null);
    try {
      const res = await fetch("/api/ai/designer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: brief }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          body.error === "not_configured"
            ? t("Yapay zekâ henüz bağlı değil. Sunucudaki NIM ayarlarını kontrol edin.", "The AI isn't connected yet. Check the server's NIM configuration.")
            : (body.error ?? t("Tasarlanamadı.", "Could not design that.")),
        );
      }
      const validHex = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
      const shared = body.number_color ?? body.brand_color;
      if (!Object.prototype.hasOwnProperty.call(THEMES, body.theme) || !validHex(shared) || !validHex(body.card_color) || !validHex(body.background_color)) {
        throw new Error(t("Geçersiz tasarım yanıtı.", "Invalid design response."));
      }
      change({ theme: body.theme, background_color: body.background_color, brand_color: shared, card_color: body.card_color, number_color: shared });
      setAiNote({ kind: "ok", text: body.why || t("Önizlemede gör, beğenirsen Kaydet.", "See it in the preview, then Save.") });
    } catch (e) {
      setAiNote({ kind: "error", text: e instanceof Error ? e.message : t("Tasarlanamadı.", "Could not design that.") });
    }
    setAiBusy(false);
  };

  return (
    <div className="fm-page" data-wide="true">
      <h1 className="fm-title">{t("Sipariş sayfası", "Order page")}</h1>
      <div className="fm-sub">
        {t("Müşterilerin QR okuttuktan sonra gördüğü sayfa", "What customers see after scanning")}
      </div>

      {!draft && error && <div className="fm-notice">{error}</div>}

      {draft && colors && (
        <div className="od-layout">
          <div>
            <section className="fm-card">
              <h2>{t("Yapay zekâ tasarımcı", "AI designer")}</h2>
              <p className="fm-help">{t("Mekanını anlat, renkleri biz seçelim. İstersen aşağıdan elle değiştir.", "Describe your venue and we'll pick the look. Fine-tune by hand below if you like.")}</p>
              <div className="od-ai">
                <input
                  className="fm-input"
                  value={brief}
                  maxLength={400}
                  placeholder={t("Örn. mahalle kafesi, sıcak, ahşap, samimi", "E.g. neighbourhood café, warm, wooden, friendly")}
                  onChange={(e) => setBrief(e.target.value)}
                  aria-label={t("Mekanını anlat", "Describe your venue")}
                />
                <button className="fm-primary" disabled={aiBusy || brief.trim().length < 3} onClick={() => void design()}>
                  {aiBusy ? t("Tasarlanıyor…", "Designing…") : t("Tasarla", "Design")}
                </button>
              </div>
              <div className="od-ai-feedback" aria-live="polite" aria-atomic="true">
                {aiBusy ? (
                  <div className="od-ai-result" data-state="generating">
                    <span className="od-ai-mark"><AiSparkles /></span>
                    <div className="od-ai-copy">
                      <div className="od-ai-heading">
                        <span className="od-ai-shimmer">{t("Tasarım hazırlanıyor", "Creating your look", "جارٍ إعداد التصميم")}</span>
                        <span className="od-ai-dots" aria-hidden="true"><i /><i /><i /></span>
                      </div>
                      <p>{t("Mekanına uygun bir renk paleti oluşturuluyor.", "Generating a colour palette for your venue.", "جارٍ إنشاء لوحة ألوان تناسب مكانك.")}</p>
                    </div>
                  </div>
                ) : aiNote?.kind === "ok" ? (
                  <div className="od-ai-result" data-state="complete">
                    <span className="od-ai-mark"><AiSparkles /></span>
                    <div className="od-ai-copy">
                      <div className="od-ai-heading">{t("Tasarımın hikayesi", "Behind the design", "فكرة التصميم")}</div>
                      <p dir="auto">{aiNote.text}</p>
                      <div className="od-ai-foot">
                        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m3.5 8 3 3 6-6" /></svg>
                        {t("Önizlemeye uygulandı · Henüz kaydedilmedi", "Applied to preview · Save to keep it", "تم تطبيقه على المعاينة · احفظ للاحتفاظ به")}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
              {aiNote?.kind === "error" && <div className="fm-notice" data-kind="error" role="alert">{aiNote.text}</div>}
            </section>

            <section className="fm-card">
              <h2>{t("Görünüm", "Looks")}</h2>
              <div className="od-themes">
                {(Object.keys(THEMES) as ThemeName[]).map((name) => {
                  const theme = THEMES[name];
                  return (
                    <button
                      key={name}
                      className="od-theme"
                      aria-pressed={draft.theme === name}
                      onClick={() =>
                        // A new look starts clean: drop the hand-picked colours.
                        change({ theme: name, background_color: null, brand_color: null, card_color: null, number_color: null })
                      }
                    >
                      <span className="od-swatch" style={{ background: theme.bg }}>
                        <i style={{ background: theme.card, color: theme.number }}>57</i>
                        <b style={{ background: theme.number }} />
                      </span>
                      {t(theme.label, theme.label)}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="fm-card">
              <h2>{t("Renkler", "Colours")}</h2>
              <div className="od-colors">
                {(
                  [
                    ["card_color", t("Fiş rengi", "Receipt colour", "لون الإيصال"), colors.card],
                    ["number_color", t("Vurgu ve fiş yazı rengi", "Accent & receipt text colour", "لون التمييز ونص الإيصال"), colors.number],
                    ["background_color", t("Arka plan rengi", "Background colour", "لون الخلفية"), colors.bg],
                  ] as const
                ).map(([field, label, value]) => (
                  <label key={field} className="fm-field">
                    <span>{label}</span>
                    <span className="od-color">
                      <input type="color" value={value} onChange={(e) => {
                        const value = e.target.value;
                        change(field === "number_color" ? { number_color: value, brand_color: value } : { [field]: value });
                      }} />
                      <button
                        className="fm-ghost"
                        disabled={field === "number_color" ? draft.number_color == null && draft.brand_color == null : draft[field] == null}
                        onClick={(e) => {
                          e.preventDefault();
                          change(field === "number_color" ? { number_color: null, brand_color: null } : { [field]: null });
                        }}
                      >
                        {t("Sıfırla", "Reset")}
                      </button>
                    </span>
                  </label>
                ))}
              </div>
              {hasLowSharedColourContrast(colors) && (
                <p className="fm-help" role="status">
                  {t("Ortak renk fiş veya sayfa arka planında zor okunabilir. Daha fazla kontrast sağlayan renkler seçin.", "The shared colour may be hard to see against the receipt or page background. Choose colours with more contrast.", "قد يصعب رؤية اللون المشترك على خلفية الإيصال أو الصفحة. اختر ألواناً ذات تباين أعلى.")}
                </p>
              )}
            </section>

            <section className="fm-card">
              <h2>{t("Animasyon", "Animation", "الرسوم المتحركة")}</h2>
              <label className="fm-check">
                <input
                  type="checkbox"
                  checked={draft.show_animated_logo !== false}
                  onChange={(e) => change({ show_animated_logo: e.target.checked })}
                />
                {t("Hareketli Alo karakterini göster", "Show animated Alo mascot", "إظهار شخصية ألو المتحركة")}
              </label>
              <p className="fm-help">
                {t("Sipariş fişindeki hareketli karakteri gösterir. Mekan logonuzu etkilemez.", "Shows the animated character on the order receipt. Does not affect your venue logo.", "يعرض الشخصية المتحركة على إيصال الطلب دون التأثير على شعار المكان.")}
              </p>
            </section>

            {UPLOADS.map((item) => {
              const url = assetUrl(draft, item.kind);
              return (
                <section key={item.kind} className="fm-card">
                  <h2>{t(item.tr, item.en)}</h2>
                  <p className="fm-help">{t(item.helpTr, item.helpEn)}</p>
                  <div className="od-upload">
                    <div
                      className="od-thumb"
                      data-cover={item.kind !== "logo"}
                      style={url ? { backgroundImage: `url(${url})` } : undefined}
                    />
                    <label>
                      <input
                        className="od-file"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={busy}
                        onChange={(e) => {
                          void upload(item, e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                      <span className="od-pick">{url ? t("Değiştir", "Replace") : t("Yükle", "Upload")}</span>
                    </label>
                    {url && (
                      <button className="fm-ghost" disabled={busy} onClick={() => void setAsset(item.kind, null)}>
                        {t("Kaldır", "Remove")}
                      </button>
                    )}
                  </div>
                  {item.kind === "banner" && (
                    <label className="fm-field">
                      <span>{t("Afişe dokununca açılacak bağlantı", "Link opened when the banner is tapped")}</span>
                      <input
                        className="fm-input"
                        type="url"
                        inputMode="url"
                        placeholder="https://…"
                        value={draft.banner_url ?? ""}
                        onChange={(e) => change({ banner_url: e.target.value || null })}
                      />
                    </label>
                  )}
                </section>
              );
            })}
            {uploadError && <div className="fm-notice">{uploadError}</div>}

            <section className="fm-card">
              <h2>{t("Bağlantılar", "Your links")}</h2>
              <p className="fm-help">
                {t(
                  "Siparişin altında düğme olarak gösterilir. Gizlemek için alanı boş bırakın.",
                  "Shown as buttons under the order. Leave a field empty to hide it.",
                )}
              </p>
              <div className="fm-grid2">
                {LINK_KINDS.map((l) => (
                  <label key={l.kind} className="fm-field">
                    <span>{t(LINK_NAME[l.kind][0], LINK_NAME[l.kind][1], LINK_NAME[l.kind][2])}</span>
                    <input
                      className="fm-input"
                      type="url"
                      inputMode="url"
                      placeholder={l.placeholder}
                      value={draft.links[l.kind] ?? ""}
                      onChange={(e) => setLink(draft, l.kind, e.target.value)}
                    />
                  </label>
                ))}
              </div>
            </section>

            <SaveBar dirty={dirty} busy={busy} justSaved={justSaved} error={error} onSave={() => void save()} />
          </div>

          <aside className="od-preview">
            <p className="fm-help">
              {t("Müşteri dili", "Customer language", "لغة العملاء")}: {draft.default_language === "tr" ? "Türkçe" : "English"}
            </p>
            <div className="fm-options">
              {STATUSES.map((s) => (
                <button
                  key={s.value}
                  className="fm-option"
                  aria-pressed={status === s.value}
                  onClick={() => setStatus(s.value)}
                >
                  {t(s.tr, s.en)}
                </button>
              ))}
            </div>
            <div className="od-phone">
              <iframe ref={frameRef} src="/track/preview" title={t("Sipariş sayfası önizlemesi", "Order page preview")} />
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
