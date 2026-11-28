"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import "./login.css";
import { reloadTo } from "@/lib/navigate";
import { guessLanguage, isLang, setLanguage, type Lang } from "@/lib/i18n";
import { AlocupMark } from "@/components/brand/AlocupMark";
import { HOME_COPY } from "@/components/site/alocup/copy";
import { PhoneField } from "./PhoneField";

/** Only ever send people to a page on this site after sign-in. */
function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/dashboard";
}

const PAID = new Set(["basic", "pro", "custom"]);

/** The website and sign-in share one language choice. */
const rememberSiteLang = (l: Lang) => {
  window.document.cookie = `alocup-lang=${l}; path=/; max-age=31536000; samesite=lax`;
};
const LANGS: { id: Lang; label: string; name: string }[] = [
  { id: "tr", label: "TR", name: "Türkçe" },
  { id: "en", label: "EN", name: "English" },
  { id: "ar", label: "ع", name: "العربية" },
];

type Text = Record<Lang, string>;
const T = {
  signin: { tr: "Giriş yap", en: "Sign in", ar: "تسجيل الدخول" },
  signup: { tr: "Hesap oluştur", en: "Create account", ar: "إنشاء حساب" },
  tagline: { tr: "Kahveniz misafirinizi arar.", en: "Your coffee calls your guests.", ar: "قهوتك تتصل بضيوفك." },
  welcome: { tr: "Tekrar hoş geldiniz", en: "Welcome back", ar: "أهلاً بعودتك" },
  start: { tr: "Kafenizi 2 dakikada kurun", en: "Set up your café in 2 minutes", ar: "جهّز مقهاك في دقيقتين" },
  trial: { tr: "Her yeni kafe 14 gün Pro dener. Kart gerekmez.", en: "Every new café tries Pro for 14 days. No card needed.", ar: "يجرّب كل مقهى جديد خطة برو لمدة 14 يوماً. بلا بطاقة." },
  business: { tr: "İşletme adı", en: "Business name", ar: "اسم المقهى" },
  name: { tr: "Adınız", en: "Your name", ar: "اسمك" },
  phone: { tr: "Telefon", en: "Phone", ar: "الهاتف" },
  country: { tr: "Ülke", en: "Country", ar: "الدولة" },
  password: { tr: "Şifre", en: "Password", ar: "كلمة المرور" },
  min: { tr: "en az 10 karakter", en: "at least 10 characters", ar: "10 أحرف على الأقل" },
  picked: { tr: "Seçtiğiniz plan:", en: "Your plan:", ar: "خطتك المختارة:" },
  pickedNote: { tr: "Önce 14 gün Pro deneyin; planı Faturalama'dan onaylarsınız.", en: "Try Pro for 14 days first; confirm the plan in Billing.", ar: "جرّب برو 14 يوماً أولاً، ثم أكّد الخطة من الفوترة." },
  lang: { tr: "Dil", en: "Language", ar: "اللغة" },
  back: { tr: "alocup.com'a dön", en: "Back to alocup.com", ar: "العودة إلى alocup.com" },
  err401: { tr: "Telefon numarası veya şifre yanlış.", en: "Wrong phone number or password.", ar: "رقم الهاتف أو كلمة المرور غير صحيحة." },
  err409: { tr: "Bu numarayla zaten bir hesap var. Giriş yapın.", en: "That phone number already has an account. Sign in instead.", ar: "يوجد حساب بهذا الرقم. سجّل الدخول بدلاً من ذلك." },
  err422: { tr: "Telefon numarasını ve diğer alanları kontrol edin.", en: "Check the phone number and the other fields.", ar: "تحقق من رقم الهاتف والحقول الأخرى." },
  err429: { tr: "Çok fazla deneme. 15 dakika sonra tekrar deneyin.", en: "Too many attempts. Try again in 15 minutes.", ar: "محاولات كثيرة. حاول بعد 15 دقيقة." },
  errNet: { tr: "Sunucuya ulaşılamıyor. Tekrar deneyin.", en: "Can't reach the server. Try again.", ar: "تعذّر الوصول إلى الخادم. حاول مجدداً." },
  errAny: { tr: "Bir sorun oluştu. Tekrar deneyin.", en: "Something went wrong. Try again.", ar: "حدث خطأ. حاول مجدداً." },
  short: { tr: "Şifre en az 10 karakter olmalı.", en: "Use a password of at least 10 characters.", ar: "استخدم كلمة مرور من 10 أحرف على الأقل." },
} satisfies Record<string, Text>;

export function LoginForm({ initial = "signin" }: { initial?: "signin" | "signup" }) {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const askedPlan = params.get("plan");
  const plan = askedPlan && PAID.has(askedPlan) ? (askedPlan as "basic" | "pro" | "custom") : null;
  const [lang, setLang] = useState<Lang>("tr");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState(initial);
  const [phone, setPhone] = useState("");
  const onPhone = useCallback((value: string) => setPhone(value), []);
  const signup = mode === "signup";
  const say = (x: Text) => x[lang];

  // The website's language (or ?lang=, or the browser's), once the page is in the browser.
  useEffect(() => {
    const asked = params.get("lang");
    const first = isLang(asked) ? asked : guessLanguage();
    // A timer, so the first language is not a state update inside the effect body.
    const id = setTimeout(() => {
      setLang(first);
      setLanguage(first);
    }, 0);
    return () => clearTimeout(id);
  }, [params]);

  const pickLang = (l: Lang) => {
    setLang(l);
    setLanguage(l);
    rememberSiteLang(l);
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (signup && String(form.get("password") ?? "").length < 10) return setError(say(T.short));
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(signup ? "/api/auth/signup" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          signup
            ? {
                storeName: form.get("storeName"),
                name: form.get("name"),
                phone,
                password: form.get("password"),
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                language: lang,
              }
            : { phone, password: form.get("password") },
        ),
      });
      if (res.ok) {
        // A plan picked on the website: straight to Billing to confirm it. Otherwise where they were going.
        reloadTo(signup && plan ? `/dashboard/billing?plan=${plan}` : next);
        return;
      }
      const map: Record<number, Text> = { 401: T.err401, 409: T.err409, 422: T.err422, 429: T.err429 };
      setError(say(map[res.status] ?? T.errAny));
    } catch {
      setError(say(T.errNet));
    }
    setBusy(false);
  };

  const planName = plan ? HOME_COPY[lang].pricing.plans[plan].name : null;

  return (
    <main className="lg-page" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
      <aside className="lg-brandside" aria-hidden="true">
        <AlocupMark className="lg-mark" />
        <p className="lg-tag">{say(T.tagline)}</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- static brand art */}
        <img className="lg-alo" src="/alocup/alo-wave.png" alt="" />
      </aside>

      <div className="lg-side">
        <div className="lg-top">
          <Link className="lg-home" href="/">
            <AlocupMark className="lg-mark-sm" title="alocup" />
          </Link>
          <div className="lg-langs" role="group" aria-label={say(T.lang)}>
            {LANGS.map((l) => (
              <button key={l.id} type="button" lang={l.id} aria-pressed={lang === l.id} aria-label={l.name} onClick={() => pickLang(l.id)}>
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <form className="lg-card" onSubmit={(e) => void submit(e)}>
          <div>
            <h1 className="lg-title">{signup ? say(T.start) : say(T.welcome)}</h1>
            {signup && <p className="lg-sub">{say(T.trial)}</p>}
          </div>

          {signup && planName && (
            <p className="lg-plan">
              <b>
                {say(T.picked)} {planName}
              </b>
              <span>{say(T.pickedNote)}</span>
            </p>
          )}

          <div className="lg-tabs" role="tablist">
            {(["signin", "signup"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
              >
                {m === "signin" ? say(T.signin) : say(T.signup)}
              </button>
            ))}
          </div>

          {signup && (
            <>
              <label className="lg-field">
                <span>{say(T.business)}</span>
                <input name="storeName" autoComplete="organization" required maxLength={150} />
              </label>
              <label className="lg-field">
                <span>{say(T.name)}</span>
                <input name="name" autoComplete="name" required maxLength={150} />
              </label>
            </>
          )}
          <PhoneField key={mode} label={say(T.phone)} countryLabel={say(T.country)} onChange={onPhone} autoFocus={!signup} />
          <label className="lg-field">
            <span>
              {say(T.password)}
              {signup && <small> · {say(T.min)}</small>}
            </span>
            <input
              name="password"
              type="password"
              dir="ltr"
              autoComplete={signup ? "new-password" : "current-password"}
              minLength={signup ? 10 : undefined}
              required
            />
          </label>

          <p className="lg-error" role="alert">
            {error}
          </p>

          <button className="lg-submit" type="submit" disabled={busy}>
            {busy ? "…" : signup ? say(T.signup) : say(T.signin)}
          </button>
        </form>
        <Link className="lg-back" href="/">
          {say(T.back)}
        </Link>
      </div>
    </main>
  );
}
