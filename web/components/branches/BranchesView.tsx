"use client";

import QRCode from "qrcode";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import "@/components/dashboard/forms.css";
import "./branches.css";
import { useLang } from "@/lib/i18n";
import { useMe } from "@/lib/use-me";

type Mode = "cashier" | "queue" | "whatsapp";
type Device = { id: string; name: string; kind: "display" | "waiting"; token: string; url: string };
type Branch = { id: string; name: string; mode: Mode; whatsapp_number: string | null; token: string; queueUrl: string; devices: Device[] };

const MODES: { id: Mode; tr: string; en: string; hTr: string; hEn: string }[] = [
  { id: "cashier", tr: "Kasadan numara", en: "Number from the cashier", hTr: "Kasiyer sipariş numarasını girer, fişe QR basılır.", hEn: "The cashier types the order number; the receipt prints a QR." },
  { id: "queue", tr: "Sıra numarası (resepsiyondaki QR)", en: "Queue number (one QR at reception)", hTr: "Müşteri tek QR'ı okutur, kendi sıra numarasını alır.", hEn: "Customers scan one QR and take their own queue number." },
  { id: "whatsapp", tr: "WhatsApp'tan sipariş", en: "Order through WhatsApp", hTr: "Müşteri sipariş için WhatsApp numaranıza yazar.", hEn: "Customers message your WhatsApp number to order." },
];

function Qr({ value, label }: { value: string; label: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(value, { margin: 1, width: 320, color: { dark: "#14110e", light: "#ffffff" } }).then(
      (u) => live && setSrc(u),
      () => live && setSrc(""),
    );
    return () => {
      live = false;
    };
  }, [value]);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img className="br-qr" src={src} alt={label} /> : <div className="br-qr" aria-hidden />;
}

function Form({ initial, onSave, onCancel, label }: { initial?: Branch; onSave: (b: { name: string; mode: Mode; whatsapp_number: string }) => Promise<string | null>; onCancel?: () => void; label: string }) {
  const { t } = useLang();
  const [name, setName] = useState(initial?.name ?? "");
  const [mode, setMode] = useState<Mode>(initial?.mode ?? "cashier");
  const [wa, setWa] = useState(initial?.whatsapp_number ?? "");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const problem = await onSave({ name, mode, whatsapp_number: wa });
    if (problem) setErr(problem);
    else if (!initial) {
      setName("");
      setWa("");
      setMode("cashier");
    }
    setBusy(false);
  };
  return (
    <form className="br-form" onSubmit={(e) => void submit(e)}>
      <label className="fm-field">
        <span>{t("Şube adı", "Branch name")}</span>
        <input className="fm-input" value={name} maxLength={80} required onChange={(e) => setName(e.target.value)} placeholder={t("Örn. AVM şubesi", "E.g. Mall branch")} />
      </label>
      <fieldset className="br-modes">
        <legend>{t("Müşteriler nasıl hizmet alır?", "How do customers get served?")}</legend>
        {MODES.map((m) => (
          <label key={m.id} className="br-mode" data-on={mode === m.id}>
            <input type="radio" name={`mode-${initial?.id ?? "new"}`} checked={mode === m.id} onChange={() => setMode(m.id)} />
            <b>{t(m.tr, m.en)}</b>
            <small>{t(m.hTr, m.hEn)}</small>
          </label>
        ))}
      </fieldset>
      {mode === "whatsapp" && (
        <label className="fm-field">
          <span>{t("WhatsApp numarası (ülke koduyla)", "WhatsApp number (with country code)")}</span>
          <input className="fm-input" inputMode="tel" value={wa} onChange={(e) => setWa(e.target.value)} placeholder="961 3 123 456" required />
        </label>
      )}
      {err && <div className="fm-notice" role="alert">{err}</div>}
      <div className="br-actions">
        <button className="fm-primary" disabled={busy || !name.trim()}>{label}</button>
        {onCancel && <button type="button" className="fm-ghost" onClick={onCancel}>{t("Vazgeç", "Cancel")}</button>}
      </div>
    </form>
  );
}

function CopyRow({ value }: { value: string }) {
  const { t } = useLang();
  const [done, setDone] = useState(false);
  return (
    <div className="br-copy">
      <input className="fm-input" readOnly value={value} onFocus={(e) => e.currentTarget.select()} aria-label={t("Bağlantı", "Link")} />
      <button
        type="button"
        className="fm-ghost"
        onClick={() => {
          void navigator.clipboard?.writeText(value).then(() => {
            setDone(true);
            setTimeout(() => setDone(false), 1500);
          });
        }}
      >
        {done ? t("Kopyalandı", "Copied") : t("Kopyala", "Copy")}
      </button>
    </div>
  );
}

export function BranchesView() {
  const { t } = useLang();
  const me = useMe();
  const [branches, setBranches] = useState<Branch[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/branches", { cache: "no-store" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? t("Şubeler yüklenemedi.", "Could not load branches."));
      setBranches(body.branches);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("Şubeler yüklenemedi.", "Could not load branches."));
    }
  }, [t]);
  useEffect(() => {
    const id = setTimeout(() => void load(), 0);
    return () => clearTimeout(id);
  }, [load]);

  const call = async (url: string, method: string, body?: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> => {
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok, data };
    } catch {
      return { ok: false, data: { error: t("Sunucuya ulaşılamıyor.", "Can't reach the server.") } };
    }
  };
  const replace = (b: Branch) => setBranches((list) => (list ?? []).map((x) => (x.id === b.id ? b : x)));
  const fail = (data: Record<string, unknown>) => setError(String(data.error ?? t("İşlem başarısız.", "That didn't work.")));

  const create = async (b: { name: string; mode: Mode; whatsapp_number: string }) => {
    const r = await call("/api/branches", "POST", b);
    if (!r.ok) return String(r.data.error ?? t("Eklenemedi.", "Could not add."));
    setBranches((list) => [...(list ?? []), r.data.branch as Branch]);
    return null;
  };
  const save = (id: string) => async (b: { name: string; mode: Mode; whatsapp_number: string }) => {
    const r = await call(`/api/branches/${id}`, "PATCH", b);
    if (!r.ok) return String(r.data.error ?? t("Kaydedilemedi.", "Could not save."));
    replace(r.data.branch as Branch);
    setEditing(null);
    return null;
  };
  const remove = async (b: Branch) => {
    if (!confirm(t(`“${b.name}” silinsin mi? Ekranları da silinir. Siparişleri kalır.`, `Delete “${b.name}”? Its screens go too. Its orders stay.`))) return;
    const r = await call(`/api/branches/${b.id}`, "DELETE");
    if (!r.ok) return fail(r.data);
    setBranches((list) => (list ?? []).filter((x) => x.id !== b.id));
  };
  const regenerate = async (b: Branch) => {
    if (!confirm(t("Yeni kod oluşturulsun mu? Basılı eski QR çalışmayı bırakır.", "Create a new code? The old printed QR stops working."))) return;
    const r = await call(`/api/branches/${b.id}/regenerate`, "POST");
    if (!r.ok) return fail(r.data);
    replace(r.data.branch as Branch);
  };
  const print = (id: string) => {
    const target = document.querySelector(`.br-card[data-id="${id}"] .br-print`);
    if (!target) return;
    target.classList.add("br-printing-now");
    document.body.dataset.printing = "1";
    const done = () => {
      target.classList.remove("br-printing-now");
      delete document.body.dataset.printing;
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    window.print();
  };

  const isOwner = me?.role === "owner";
  const waLink = (b: Branch) => `https://wa.me/${b.whatsapp_number}`;

  return (
    <main className="fm-page" data-wide="true">
      <h1 className="fm-title">{t("Şubeler ve kodlar", "Branches and codes")}</h1>
      <p className="fm-sub">{t("Her şube için müşterinin nasıl hizmet alacağını ve ekranlarını ayarla.", "Set how each branch serves customers, and its screens.")}</p>

      {error && <div className="fm-notice" role="alert">{error}</div>}

      {branches !== null && branches.length === 0 && (
        <section className="fm-card br-empty">
          <h2>{t("Henüz şube yok", "No branches yet")}</h2>
          <p className="fm-help">{t("Tek mekânın varsa şube eklemene gerek yok. Birden fazla şuben varsa her biri için ayrı ad, kod ve ekran tanımla.", "If you have one location you don't need branches. With several, give each its own name, code and screens.")}</p>
        </section>
      )}

      <ul className="br-list">
        {(branches ?? []).map((b) => (
          <li key={b.id} className="fm-card br-card" data-id={b.id}>
            {editing === b.id ? (
              <Form initial={b} label={t("Kaydet", "Save")} onSave={save(b.id)} onCancel={() => setEditing(null)} />
            ) : (
              <>
                <header className="br-head">
                  <div>
                    <h2>{b.name}</h2>
                    <span className="br-badge">{t(MODES.find((m) => m.id === b.mode)!.tr, MODES.find((m) => m.id === b.mode)!.en)}</span>
                  </div>
                  <div className="br-actions">
                    <button className="fm-ghost" onClick={() => setEditing(b.id)}>{t("Düzenle", "Edit")}</button>
                    {isOwner && <button className="fm-ghost br-danger" onClick={() => void remove(b)}>{t("Sil", "Delete")}</button>}
                  </div>
                </header>

                <section className="br-code br-print">
                  <h3>{t("Müşteri kodu", "Customer code")}</h3>
                  {b.mode === "queue" && (
                    <div className="br-codeBody">
                      <Qr value={b.queueUrl} label={`${b.name} QR`} />
                      <div>
                        <p className="fm-help">{t("Resepsiyona koy. Müşteri okutur, kendi sıra numarasını alır ve siparişini telefonundan takip eder.", "Put this at reception. Customers scan it, take their own queue number and follow the order on their phone.")}</p>
                        <CopyRow value={b.queueUrl} />
                        <div className="br-actions">
                          <button className="fm-ghost" onClick={() => print(b.id)}>{t("Yazdır", "Print")}</button>
                          <button className="fm-ghost" onClick={() => void regenerate(b)}>{t("Yeni kod", "New code")}</button>
                        </div>
                      </div>
                    </div>
                  )}
                  {b.mode === "whatsapp" && b.whatsapp_number && (
                    <div className="br-codeBody">
                      <Qr value={waLink(b)} label={`${b.name} WhatsApp QR`} />
                      <div>
                        <p className="fm-help">{t("Müşteri okutunca WhatsApp'ta sana yazar. Siparişi panelden girip müşteriye takip bağlantısını gönderirsin.", "Customers scan to message you on WhatsApp. You enter the order in the dashboard and send them the tracking link.")}</p>
                        <CopyRow value={waLink(b)} />
                        <div className="br-actions">
                          <button className="fm-ghost" onClick={() => print(b.id)}>{t("Yazdır", "Print")}</button>
                        </div>
                      </div>
                    </div>
                  )}
                  {b.mode === "cashier" && (
                    <p className="fm-help">
                      {t("Kasada sipariş numarasını gir; müşterinin fişine QR basılır. Kasaya konan QR afişi ", "Enter the order number at the till; the receipt prints a QR. The counter poster is on the ")}
                      <Link href="/dashboard/screens">{t("Ekranlar", "Screens")}</Link>
                      {t(" sayfasında.", " page.")}
                    </p>
                  )}
                </section>

                <DeviceList branch={b} call={call} replace={replace} fail={fail} />
              </>
            )}
          </li>
        ))}
      </ul>

      <section className="fm-card">
        <h2>{t("Şube ekle", "Add a branch")}</h2>
        <Form label={t("Şubeyi ekle", "Add branch")} onSave={create} />
      </section>
    </main>
  );
}

function DeviceList({ branch, call, replace, fail }: { branch: Branch; call: (u: string, m: string, b?: unknown) => Promise<{ ok: boolean; data: Record<string, unknown> }>; replace: (b: Branch) => void; fail: (d: Record<string, unknown>) => void }) {
  const { t } = useLang();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"display" | "waiting">("display");
  const [busy, setBusy] = useState(false);
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await call(`/api/branches/${branch.id}/devices`, "POST", { name, kind });
    if (r.ok) {
      replace(r.data.branch as Branch);
      setName("");
    } else fail(r.data);
    setBusy(false);
  };
  const remove = async (d: Device) => {
    if (!confirm(t(`“${d.name}” kaldırılsın mı? Bağlantısı hemen çalışmayı bırakır.`, `Remove “${d.name}”? Its link stops working at once.`))) return;
    const r = await call(`/api/branches/${branch.id}/devices/${d.id}`, "DELETE");
    r.ok ? replace(r.data.branch as Branch) : fail(r.data);
  };
  const renew = async (d: Device) => {
    if (!confirm(t("Yeni bağlantı oluşturulsun mu? Eski bağlantı çalışmayı bırakır.", "Create a new link? The old one stops working."))) return;
    const r = await call(`/api/branches/${branch.id}/devices/${d.id}/regenerate`, "POST");
    r.ok ? replace(r.data.branch as Branch) : fail(r.data);
  };
  return (
    <section className="br-devices">
      <h3>{t("Ekranlar", "Screens")}</h3>
      {branch.devices.length === 0 && <p className="fm-help">{t("Bu şubeye ekran ekle: kasadaki iPad (müşteri QR) veya bekleme salonundaki TV. Her ekran yalnızca bu şubenin siparişlerini gösterir.", "Add a screen to this branch: the iPad at the till (customer QR) or the TV in the waiting area. Each screen shows only this branch's orders.")}</p>}
      <ul>
        {branch.devices.map((d) => (
          <li key={d.id}>
            <div className="br-devHead">
              <b>{d.name}</b>
              <span className="br-badge">{d.kind === "display" ? t("iPad · müşteri QR", "iPad · customer QR") : t("TV · bekleme", "TV · waiting")}</span>
            </div>
            <CopyRow value={d.url} />
            <div className="br-actions">
              <a className="fm-ghost br-open" href={d.url} target="_blank" rel="noreferrer">{t("Aç", "Open")}</a>
              <button className="fm-ghost" onClick={() => void renew(d)}>{t("Yeni bağlantı", "New link")}</button>
              <button className="fm-ghost br-danger" onClick={() => void remove(d)}>{t("Kaldır", "Remove")}</button>
            </div>
          </li>
        ))}
      </ul>
      <form className="br-addDev" onSubmit={(e) => void add(e)}>
        <input className="fm-input" value={name} maxLength={80} required onChange={(e) => setName(e.target.value)} placeholder={t("Ekran adı, örn. Kasa iPad'i", "Screen name, e.g. Till iPad")} aria-label={t("Ekran adı", "Screen name")} />
        <select className="fm-input" value={kind} onChange={(e) => setKind(e.target.value as "display" | "waiting")} aria-label={t("Ekran türü", "Screen type")}>
          <option value="display">{t("iPad · müşteri QR", "iPad · customer QR")}</option>
          <option value="waiting">{t("TV · bekleme", "TV · waiting")}</option>
        </select>
        <button className="fm-primary" disabled={busy || !name.trim()}>{t("Ekran ekle", "Add screen")}</button>
      </form>
    </section>
  );
}
