"use client";

import { useEffect, useRef, useState } from "react";
import "./waiting.css";
import { reloadTo } from "@/lib/navigate";
import { isLang, type Lang } from "@/lib/i18n";

type Entry = { id: string; number: number; ring: string | null };
type Board = { ready: Entry[]; preparing: Entry[] };
type WaitingData = Board & { default_language?: unknown };

type Props = { token?: string };

const COPY = {
  tr: {
    ready: "Hazır",
    preparing: "Hazırlanıyor",
    empty: "Şu an hazır sipariş yok",
    offline: "Bağlantı bekleniyor",
    voiceOn: "Sesli anons açık",
    voiceOff: "Sesli anonsu aç",
    voiceEnabled: "Ses açık",
    announcement: (number: number) => `Sipariş ${number} hazır`,
    locale: "tr-TR",
  },
  en: {
    ready: "Ready",
    preparing: "Preparing",
    empty: "No orders ready right now",
    offline: "Reconnecting…",
    voiceOn: "Voice on",
    voiceOff: "Turn voice on",
    voiceEnabled: "Voice enabled",
    announcement: (number: number) => `Order ${number} is ready`,
    locale: "en-US",
  },
  ar: {
    ready: "جاهز",
    preparing: "قيد التحضير",
    empty: "لا توجد طلبات جاهزة الآن",
    offline: "جارٍ إعادة الاتصال…",
    voiceOn: "النداء الصوتي مفعّل",
    voiceOff: "فعّل النداء الصوتي",
    voiceEnabled: "تم تفعيل الصوت",
    announcement: (number: number) => `الطلب رقم ${number} جاهز`,
    locale: "ar-SA",
  },
} satisfies Record<Lang, {
  ready: string; preparing: string; empty: string; offline: string;
  voiceOn: string; voiceOff: string; voiceEnabled: string;
  announcement: (number: number) => string; locale: string;
}>;

const POLL_MS = 2000;
/** How long a newly ready number stays highlighted. */
const FRESH_MS = 12000;

/** One call per order per ring: "ring again" calls the number out again. */
const callKey = (e: Entry) => `${e.id}:${e.ring ?? ""}`;

function speak(text: string, lang: Lang) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = COPY[lang].locale;
  u.rate = 0.92;
  window.speechSynthesis.speak(u);
}

function callOut(number: number, lang: Lang) {
  speak(COPY[lang].announcement(number), lang);
}

export function WaitingScreen({ token }: Props = {}) {
  return <WaitingContent key={token ?? "staff"} token={token} />;
}

function WaitingContent({ token }: Props) {
  const [board, setBoard] = useState<Board | null>(null);
  const [offline, setOffline] = useState(false);
  const [voice, setVoice] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const called = useRef<Set<string> | null>(null);
  const voiceRef = useRef(false);
  const [language, setLanguage] = useState<Lang | null>(null);
  const [startupError, setStartupError] = useState<string | null>(null);

  useEffect(() => {
    // One language per screen session. Read it from the existing data route
    // only until the first successful load; later polls fetch orders only.
    let loadedLanguage: Lang | null = null;
    let stopped = false;
    let inFlight = false;
    const controller = new AbortController();
    const highlightTimers = new Set<ReturnType<typeof setTimeout>>();
    const tick = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const endpoint = token ? `/api/screen/${encodeURIComponent(token)}/data` : "/api/waiting";
        const res = await fetch(loadedLanguage === null ? `${endpoint}?include_language=1` : endpoint, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (res.status === 401 && !token) {
          reloadTo("/login?next=/waiting");
          return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const next = (await res.json()) as WaitingData;
        if (stopped) return;
        if (!Array.isArray(next.ready) || !Array.isArray(next.preparing)) {
          throw new Error("Invalid waiting data");
        }
        if (loadedLanguage === null) {
          if (!isLang(next.default_language)) throw new Error("Missing or invalid default_language");
          loadedLanguage = next.default_language;
          setLanguage(loadedLanguage);
          setStartupError(null);
        }
        setBoard(next);
        setOffline(false);

        const keys = next.ready.map(callKey);
        if (called.current === null) {
          // First load: don't call out orders that were already waiting.
          called.current = new Set(keys);
          return;
        }
        const news = next.ready.filter((e) => !called.current!.has(callKey(e)));
        if (news.length === 0) return;
        for (const e of news) {
          called.current.add(callKey(e));
          if (voiceRef.current) callOut(e.number, loadedLanguage);
        }
        const ids = news.map((e) => e.id);
        setFresh((old) => new Set([...old, ...ids]));
        const timer = setTimeout(() => {
          highlightTimers.delete(timer);
          setFresh((old) => new Set([...old].filter((id) => !ids.includes(id))));
        }, FRESH_MS);
        highlightTimers.add(timer);
      } catch (error) {
        if (!stopped) {
          setOffline(true);
          if (loadedLanguage === null) {
            setStartupError(error instanceof Error ? error.message : "Request failed");
          }
        }
      } finally {
        inFlight = false;
      }
    };
    void tick();
    const id = setInterval(() => void tick(), POLL_MS);
    return () => {
      stopped = true;
      clearInterval(id);
      controller.abort();
      highlightTimers.forEach(clearTimeout);
      if (voiceRef.current && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [token]);

  const toggleVoice = () => {
    if (language === null) return;
    const on = !voice;
    setVoice(on);
    voiceRef.current = on;
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    if (on) {
      // Browsers only allow speech after a tap: this also proves it works.
      speak(COPY[language].voiceEnabled, language);
    }
  };

  if (language === null) {
    return (
      <main className="wt-page" aria-busy="true">
        {startupError && (
          <p className="wt-empty" role="status" lang="en" style={{ padding: 24 }}>
            Could not load waiting screen settings ({startupError}). Retrying…
          </p>
        )}
      </main>
    );
  }

  const copy = COPY[language];
  return (
    <main className="wt-page" lang={language} dir={language === "ar" ? "rtl" : "ltr"}>
      <section className="wt-ready">
        <h1 className="wt-heading">
          {copy.ready}
        </h1>
        {board && board.ready.length === 0 && (
          <p className="wt-empty">{copy.empty}</p>
        )}
        <ul className="wt-numbers" aria-live="polite">
          {board?.ready.map((e) => (
            <li key={e.id} data-fresh={fresh.has(e.id)}>
              {e.number}
            </li>
          ))}
        </ul>
      </section>

      <section className="wt-preparing">
        <h2 className="wt-heading">
          {copy.preparing}
        </h2>
        <ul className="wt-small">
          {board?.preparing.map((e) => (
            <li key={e.id}>{e.number}</li>
          ))}
        </ul>
      </section>

      <footer className="wt-foot">
        {offline && <span className="wt-offline">{copy.offline}</span>}
        <button className="wt-voice" data-on={voice} onClick={toggleVoice} aria-pressed={voice}>
          {voice ? copy.voiceOn : copy.voiceOff}
        </button>
      </footer>
    </main>
  );
}
