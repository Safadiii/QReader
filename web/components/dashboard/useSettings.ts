"use client";

import { useCallback, useEffect, useState } from "react";
import type { AssetKind, Design } from "@/lib/design";
import { reloadTo } from "@/lib/navigate";
import { isLang, saveLanguage, useLang } from "@/lib/i18n";

type SettingsError = { kind: "request"; status: number } | { kind: "network" };

class SettingsRequestError extends Error {
  constructor(public readonly status: number) {
    super(`Request failed (${status})`);
  }
}

const describeError = (err: unknown): SettingsError =>
  err instanceof SettingsRequestError
    ? { kind: "request", status: err.status }
    : { kind: "network" };

async function call(url: string, init?: RequestInit): Promise<Design> {
  const res = await fetch(url, { cache: "no-store", ...init });
  if (res.status === 401) reloadTo(`/login?next=${window.location.pathname}`);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new SettingsRequestError(res.status);
  return body;
}

/** Loads the store's settings and keeps an editable draft of them. */
export function useSettings({ syncLanguage = false }: { syncLanguage?: boolean } = {}) {
  const { lang, t } = useLang();
  const [saved, setSaved] = useState<Design | null>(null);
  const [draft, setDraft] = useState<Design | null>(null);
  const [failure, setError] = useState<SettingsError | null>(null);
  const [busy, setBusy] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [languageSaveFailed, setLanguageSaveFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    call("/api/kitchen/settings")
      .then((settings) => {
        if (cancelled) return;
        setSaved(settings);
        setDraft(settings);
      })
      .catch((err) => !cancelled && setError(describeError(err)));
    return () => {
      cancelled = true;
    };
  }, []);

  const change = useCallback((patch: Partial<Design>) => {
    setDraft((d) => (d ? { ...d, ...patch } : d));
    setJustSaved(false);
  }, []);

  const save = useCallback(async () => {
    if (!draft) return;
    setBusy(true);
    setError(null);
    setJustSaved(false);
    try {
      // store_id and assets are the server's to set.
      const { store_id: _id, assets: _assets, ...body } = draft;
      void _id;
      void _assets;
      const settings = await call("/api/kitchen/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setSaved(settings);
      setDraft(settings);

      if (syncLanguage && isLang(settings.default_language)) {
        // The venue save succeeded. Now persist the same language for this staff account.
        try {
          const res = await saveLanguage(settings.default_language);
          if (!res.ok) throw new SettingsRequestError(res.status);
          setLanguageSaveFailed(false);
        } catch (err) {
          setLanguageSaveFailed(true);
          throw err;
        }
      }
      setJustSaved(true);
    } catch (err) {
      setError(describeError(err));
    }
    setBusy(false);
  }, [draft, syncLanguage]);

  /** Images save at once; other unsaved edits in the draft are kept. */
  const setAsset = useCallback(async (kind: AssetKind, image: Blob | null) => {
    setBusy(true);
    setError(null);
    try {
      const settings = await call(
        `/api/kitchen/assets/${kind}`,
        image ? { method: "PUT", body: image } : { method: "DELETE" },
      );
      setSaved((s) => (s ? { ...s, assets: settings.assets } : s));
      setDraft((d) => (d ? { ...d, assets: settings.assets } : d));
    } catch (err) {
      setError(describeError(err));
    }
    setBusy(false);
  }, []);

  const error = languageSaveFailed
    ? t(
        "Mekan ayarları kaydedildi ancak hesap dili kaydedilemedi. Tekrar deneyin.",
        "Venue settings were saved, but the account language could not be saved. Please try again.",
        "تم حفظ إعدادات المكان، ولكن تعذّر حفظ لغة الحساب. حاول مرة أخرى.",
      )
    : failure === null
    ? null
    : failure.kind === "request"
      ? t(`İstek başarısız (${failure.status}).`, `Request failed (${failure.status}).`)
      : t("Sunucuya ulaşılamıyor.", "Can't reach the server.");

  const languageMismatch =
    syncLanguage && draft !== null && isLang(draft.default_language) && draft.default_language !== lang;
  const dirty =
    saved !== null && draft !== null &&
    (JSON.stringify(saved) !== JSON.stringify(draft) || languageMismatch || languageSaveFailed);
  return { draft, change, save, setAsset, error, busy, dirty, justSaved };
}
