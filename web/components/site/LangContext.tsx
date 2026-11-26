"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { COPY, LANG_COOKIE, type Copy, type Lang } from "@/lib/site-copy";

type Ctx = { lang: Lang; t: Copy; setLang: (l: Lang) => void };
const LangCtx = createContext<Ctx | null>(null);

/** The site's language. Turkish by default; the visitor's pick is remembered in a cookie. */
export function SiteProvider({ initial, children }: { initial: Lang; children: ReactNode }) {
  const [lang, set] = useState<Lang>(initial);
  // Keep <html lang> right so uppercase text uses the correct letters (English "is" must not become "İS").
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const setLang = useCallback((l: Lang) => {
    set(l);
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
  }, []);
  const value = useMemo(() => ({ lang, t: COPY[lang], setLang }), [lang, setLang]);
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export function useSite() {
  const c = useContext(LangCtx);
  if (!c) throw new Error("useSite outside SiteProvider");
  return c;
}

export function LangSwitch() {
  const { lang, setLang } = useSite();
  return (
    <div className="mk-lang" data-lang={lang} role="group" aria-label="Language">
      <i aria-hidden />
      <button aria-pressed={lang === "tr"} onClick={() => setLang("tr")}>TR</button>
      <button aria-pressed={lang === "en"} onClick={() => setLang("en")}>EN</button>
    </div>
  );
}
