"use client";

import { useEffect, useSyncExternalStore } from "react";
import { toArabic } from "./i18n-ar";

/**
 * The staff dashboard's language. It belongs to the signed-in person (saved on their account),
 * not to the venue: the venue's guest language lives in the settings and only affects guest pages.
 */
export type Lang = "tr" | "en" | "ar";

const KEY = "qreader-lang"; // this browser's last language, so the first paint is right
const COOKIE = "staff-lang"; // read by server routes to answer errors in the same language
const SITE_COOKIE = "alocup-lang"; // the language picked on the website
const listeners = new Set<() => void>();
let current: Lang = "tr";
let started = false;
let languageRevision = 0;

export const isLang = (v: unknown): v is Lang => v === "tr" || v === "en" || v === "ar";

function apply(next: Lang) {
  current = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* storage can be unavailable; the account keeps the real choice */
  }
  document.cookie = `${COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.lang = next;
  document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
  listeners.forEach((fn) => fn());
}

/** Store a staff member's language on their account. */
function writeLanguage(next: Lang) {
  return fetch("/api/auth/language", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ language: next }),
  });
}

/** Switches every staff screen at once. `save` also stores it on the signed-in person's account. */
export function setLanguage(next: Lang, save = false) {
  languageRevision += 1;
  if (next !== current) apply(next);
  if (save) void writeLanguage(next).catch(() => {});
}

/** Settings needs a checked save, not a fire-and-forget account update. */
export async function saveLanguage(next: Lang): Promise<Response> {
  const res = await writeLanguage(next);
  if (res.ok) {
    languageRevision += 1;
    apply(next);
  }
  return res;
}

const readCookie = (name: string) =>
  document.cookie
    .split(/;\s*/)
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1);

/** Once per page load: the last known language at once, then the person's saved one. */
function start() {
  if (started) return;
  started = true;
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(KEY);
  } catch {
    /* ignore */
  }
  if (isLang(stored)) apply(stored);
  const revision = languageRevision;
  fetch("/api/auth/me", { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : null))
    .then(async (me) => {
      if (!me || revision !== languageRevision) return; // signed out (the sign-in page): keep the browser's / website's choice
      if (isLang(me.language)) return setLanguage(me.language);
      // Not chosen yet (accounts from before this setting): keep what this person saw until now,
      // which was this browser's language, else the website's, else the venue's, and save it once.
      let first: Lang | null = isLang(stored) ? stored : null;
      const site = readCookie(SITE_COOKIE);
      if (!first && isLang(site)) first = site;
      if (!first) {
        const venue = await fetch("/api/kitchen/settings", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null);
        if (isLang(venue?.default_language)) first = venue.default_language;
      }
      if (revision === languageRevision) setLanguage(first ?? "tr", true);
    })
    .catch(() => {});
}

/** For screens before sign-in: the website's language, else the browser's. */
export function guessLanguage(): Lang {
  const site = readCookie(SITE_COOKIE);
  if (isLang(site)) return site;
  try {
    const stored = localStorage.getItem(KEY);
    if (isLang(stored)) return stored;
  } catch {
    /* ignore */
  }
  const nav = (navigator.language || "").slice(0, 2);
  return isLang(nav) ? nav : "tr";
}

const pick = (lang: Lang, tr: string, en: string, ar?: string) =>
  lang === "tr" ? tr : lang === "en" ? en : (ar ?? toArabic(en) ?? en);

/** Same as `t`, for plain functions outside React (e.g. error messages built at call time). */
export const tt = (tr: string, en: string, ar?: string) => pick(current, tr, en, ar);

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

/** `t(turkish, english, arabic?)`: the text in this person's dashboard language. */
export function useLang() {
  const lang = useSyncExternalStore(subscribe, () => current, () => "tr" as Lang);
  useEffect(start, []);
  const t = (tr: string, en: string, ar?: string) => pick(lang, tr, en, ar);
  return { lang, t, rtl: lang === "ar" };
}
