"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import "./forms.css";
import "./setup.css";
import { useLang } from "@/lib/i18n";
import { gsap, MQ } from "@/lib/gsap";

type StepId = "venue" | "look" | "ordering" | "menu" | "loyalty" | "team" | "qr" | "test";
type Step = { id: StepId; done: boolean; optional: boolean; skipped: boolean; detail: string | null };
type Setup = { steps: Step[]; hidden: boolean; required_done: number; required_total: number };

const STEP: Record<StepId, { href: string; tr: [string, string]; en: [string, string]; ar: [string, string] }> = {
  venue: {
    href: "/dashboard/settings",
    tr: ["Mekan bilgileri", "Adınızı ve misafir sayfasının dilini kontrol edin."],
    en: ["Venue details", "Check your name and the guest page language."],
    ar: ["بيانات المكان", "تحقق من الاسم ولغة صفحة الضيف."],
  },
  look: {
    href: "/dashboard/page",
    tr: ["Misafir sayfası ve logo", "Logonuzu yükleyin, renkleri seçin."],
    en: ["Guest page and logo", "Upload your logo and pick the colours."],
    ar: ["صفحة الضيف والشعار", "ارفع شعارك واختر الألوان."],
  },
  ordering: {
    href: "/dashboard/ordering",
    tr: ["Sipariş yolları", "Kasa her zaman açık. Araba ve masa siparişini isterseniz açın, sonra kaydedin."],
    en: ["Ways to order", "The counter is always on. Turn on car and table orders if you want them, then save."],
    ar: ["طرق الطلب", "الكاونتر مفعّل دائماً. فعّل طلبات السيارة والطاولة إن أردت، ثم احفظ."],
  },
  menu: {
    href: "/dashboard/menu",
    tr: ["Dijital menü", "Ürünlerinizi ekleyin ve menüyü açın."],
    en: ["Digital menu", "Add your items and turn the menu on."],
    ar: ["القائمة الرقمية", "أضف أصنافك وفعّل القائمة."],
  },
  loyalty: {
    href: "/dashboard/loyalty",
    tr: ["Sadakat kartı", "Kaç damgada ödül verileceğini seçin."],
    en: ["Loyalty card", "Choose how many stamps earn the reward."],
    ar: ["بطاقة الولاء", "اختر عدد الأختام اللازمة للمكافأة."],
  },
  team: {
    href: "/dashboard/team",
    tr: ["Ekip", "Baristalarınıza kendi girişlerini verin."],
    en: ["Team", "Give your baristas their own sign-in."],
    ar: ["الفريق", "امنح فريقك حسابات دخول خاصة."],
  },
  qr: {
    href: "/dashboard/screens",
    tr: ["QR'ı yerleştirin", "Kasa afişini yazdırın ya da iPad ekranını açın. Bir misafir QR okuttuğunda bu adım kendiliğinden tamamlanır."],
    en: ["Put the QR out", "Print the counter poster or open the iPad screen. This ticks itself once a guest scans a QR."],
    ar: ["ضع رمز QR", "اطبع ملصق الكاونتر أو افتح شاشة iPad. تكتمل هذه الخطوة تلقائياً عندما يمسح ضيف رمز QR."],
  },
  test: {
    href: "/dashboard",
    tr: ["İlk siparişinizi deneyin", "Bir sipariş girin, QR'ı telefonunuzla okutun, Hazır'a basın: telefonunuz çalsın."],
    en: ["Test your first order", "Enter an order, scan its QR with your phone, press Ready: your phone rings."],
    ar: ["جرّب طلبك الأول", "أدخل طلباً، امسح رمزه بهاتفك، اضغط «جاهز»: سيرن هاتفك."],
  },
};

/**
 * The owner's setup guide, built from what is really saved. Optional steps can be skipped,
 * the whole guide can be hidden and brought back from Setup & help. The order board stays usable.
 */
export function SetupGuide({ mode = "board" }: { mode?: "board" | "page" }) {
  const { t, lang } = useLang();
  const [setup, setSetup] = useState<Setup | null>(null);
  const [open, setOpenState] = useState(true);
  // Collapsed or not is remembered on this device, so the order board stays in view during service.
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        if (localStorage.getItem("alocup-setup-collapsed") === "1") setOpenState(false);
      } catch {}
    }, 0);
    return () => clearTimeout(id);
  }, []);
  const setOpen = (fn: (v: boolean) => boolean) =>
    setOpenState((v) => {
      const next = fn(v);
      try {
        localStorage.setItem("alocup-setup-collapsed", next ? "0" : "1");
      } catch {}
      return next;
    });
  const [testing, setTesting] = useState(false);
  const bar = useRef<HTMLSpanElement>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/setup", { cache: "no-store" }).catch(() => null);
    if (res?.ok) setSetup(await res.json());
  }, []);

  useEffect(() => {
    const id = setTimeout(() => void load(), 0);
    // Recheck while the guide is on screen: a scanned QR or a finished order ticks steps.
    const poll = setInterval(() => !document.hidden && void load(), 10000);
    return () => {
      clearTimeout(id);
      clearInterval(poll);
    };
  }, [load]);

  const change = async (body: Record<string, unknown>) => {
    const res = await fetch("/api/setup", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    if (res?.ok) setSetup(await res.json());
  };

  const total = setup ? setup.steps.filter((s) => !s.optional || !s.skipped).length : 0;
  const done = setup ? setup.steps.filter((s) => s.done).length : 0;
  const pct = total ? Math.round((done / total) * 100) : 0;

  // The progress bar grows smoothly when a step is ticked.
  useEffect(() => {
    if (!bar.current) return;
    if (window.matchMedia(MQ.reduce).matches) gsap.set(bar.current, { scaleX: pct / 100 });
    else gsap.to(bar.current, { scaleX: pct / 100, duration: 0.5, ease: "power2.out" });
  }, [pct]);

  if (!setup) return null;
  if (setup.hidden && mode === "board") return null;
  const allRequired = setup.required_done === setup.required_total;
  if (mode === "board" && allRequired && done === total) return null;

  const label = (id: StepId) => STEP[id][lang];
  const startTest = () => {
    setTesting(true);
    const input = document.getElementById("kd-number") as HTMLInputElement | null;
    if (input) {
      input.scrollIntoView({ behavior: window.matchMedia(MQ.reduce).matches ? "auto" : "smooth", block: "center" });
      input.focus();
    }
  };

  return (
    <section className="su" data-mode={mode} aria-labelledby="su-title">
      <header className="su-head">
        {/* eslint-disable-next-line @next/next/no-img-element -- static brand art */}
        <img className="su-alo" src="/alocup/alo-check.png" alt="" />
        <div className="su-headtext">
          <h2 id="su-title">{allRequired ? t("Hazırsınız!", "You're ready!", "أنت جاهز!") : t("Kafenizi kuralım", "Let's set up your café", "لنجهّز مقهاك")}</h2>
          <p>
            {t(
              `${setup.required_done}/${setup.required_total} gerekli adım tamam · ${done}/${total} toplam`,
              `${setup.required_done} of ${setup.required_total} required steps done · ${done} of ${total} overall`,
              `${setup.required_done} من ${setup.required_total} خطوات أساسية · ${done} من ${total} إجمالاً`,
            )}
          </p>
          <span className="su-track" aria-hidden>
            <span className="su-fill" ref={bar} />
          </span>
        </div>
        <div className="su-headbtns">
          {mode === "board" && (
            <button type="button" className="fm-ghost" aria-expanded={open} aria-controls="su-list" onClick={() => setOpen((v) => !v)}>
              {open ? t("Küçült", "Collapse", "تصغير") : t("Göster", "Show steps", "اعرض الخطوات")}
            </button>
          )}
          {mode === "board" ? (
            <button type="button" className="fm-ghost" onClick={() => void change({ hidden: true })}>
              {t("Gizle", "Hide guide", "إخفاء الدليل")}
            </button>
          ) : (
            setup.hidden && (
              <button type="button" className="fm-ghost" onClick={() => void change({ hidden: false })}>
                {t("Siparişler sayfasında göster", "Show on the Orders page", "اعرضه في صفحة الطلبات")}
              </button>
            )
          )}
        </div>
      </header>

      {(open || mode === "page") && (
        <ol className="su-list" id="su-list">
          {setup.steps.map((s, i) => {
            const [title, help] = label(s.id);
            const state = s.done ? "done" : s.skipped ? "skipped" : "todo";
            return (
              <li key={s.id} className="su-step" data-state={state}>
                <span className="su-n" aria-hidden>
                  {s.done ? "✓" : i + 1}
                </span>
                <div className="su-text">
                  <b>
                    {title}{" "}
                    <small>{s.optional ? t("isteğe bağlı", "optional", "اختيارية") : t("gerekli", "required", "أساسية")}</small>
                  </b>
                  <span>{help}</span>
                  <span className="su-sr">
                    {s.done ? t("Tamamlandı", "Done", "تمت") : s.skipped ? t("Atlandı", "Skipped", "تم تخطيها") : t("Yapılacak", "To do", "قيد الانتظار")}
                  </span>
                </div>
                <div className="su-act">
                  {s.id === "test" && !s.done ? (
                    mode === "board" ? (
                      <button type="button" className="fm-primary su-go" onClick={startTest}>
                        {t("Deneme siparişi gir", "Test your first order", "جرّب طلبك الأول")}
                      </button>
                    ) : (
                      <Link className="fm-primary su-go" href="/dashboard">
                        {t("Siparişlere git", "Go to Orders", "اذهب إلى الطلبات")}
                      </Link>
                    )
                  ) : !s.done && !s.skipped ? (
                    <Link className="fm-ghost su-link" href={STEP[s.id].href}>
                      {t("Aç", "Open", "فتح")}
                    </Link>
                  ) : null}
                  {s.id === "qr" && !s.done && (
                    <button type="button" className="fm-ghost" onClick={() => void change({ confirm: "qr" })}>
                      {t("Yerleştirdim", "I've put it out", "وضعته")}
                    </button>
                  )}
                  {s.optional && !s.done && !s.skipped && (
                    <button type="button" className="su-skip" onClick={() => void change({ skip: s.id })}>
                      {t("Atla", "Skip", "تخطَّ")}
                    </button>
                  )}
                  {s.skipped && (
                    <button type="button" className="su-skip" onClick={() => void change({ unskip: s.id })}>
                      {t("Geri al", "Undo skip", "تراجع")}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {testing && (
        <div className="su-test" role="status">
          <b>{t("Deneme siparişi", "Test order", "طلب تجريبي")}</b>
          <ol>
            <li>{t("Aşağıya 1 yazın ve Yeni sipariş'e basın.", "Type 1 below and press New order.", "اكتب 1 بالأسفل واضغط «طلب جديد».")}</li>
            <li>{t("Siparişin QR'ını telefonunuzla okutun.", "Scan the order's QR with your phone.", "امسح رمز QR للطلب بهاتفك.")}</li>
            <li>{t("Hazır'a basın: telefonunuz çalar. Bu adım kendiliğinden tamamlanır.", "Press Ready: your phone rings. This step ticks itself.", "اضغط «جاهز»: سيرن هاتفك. وتكتمل الخطوة تلقائياً.")}</li>
          </ol>
          <button type="button" className="su-skip" onClick={() => setTesting(false)}>
            {t("Kapat", "Close", "إغلاق")}
          </button>
        </div>
      )}
    </section>
  );
}
