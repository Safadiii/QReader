"use client";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import type { Order } from "./types";
import "./pager.css";

function ping(ctx: AudioContext) {
  [660, 880].forEach((hz, i) => {
    const start = ctx.currentTime + i * 0.14;
    const note = ctx.createOscillator();
    const gain = ctx.createGain();
    note.frequency.value = hz;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.16, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
    note.connect(gain).connect(ctx.destination);
    note.start(start);
    note.stop(start + 0.36);
  });
}

type Note = { id: string; number: number; message: string; at: string; resolved: string | null; branch: string | null };

function Inbox() {
  const { t, lang } = useLang();
  const [items, set] = useState<Note[] | null>(null);
  const [error, fail] = useState(false);
  const [pending, busy] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const res = await fetch("/api/kitchen/feedback", { cache: "no-store" });
        if (!res.ok) throw Error();
        const data = await res.json();
        if (live) { set(data); fail(false); }
      } catch { if (live) fail(true); }
    };
    void load();
    const timer = setInterval(load, 8000);
    return () => { live = false; clearInterval(timer); };
  }, []);
  async function resolve(id: string) {
    busy(true);
    try {
      const res = await fetch("/api/kitchen/feedback", { method: "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      if (!res.ok) throw Error();
      set(prev => prev?.map(n => n.id === id ? { ...n, resolved: new Date().toISOString() } : n) ?? null);
      fail(false);
    } catch { fail(true); } finally { busy(false); }
  }
  return <>
    <button onClick={() => modal.current?.showModal()}>{t("Özel notlar", "Private notes", "ملاحظات خاصة")}
      <b>{items?.filter(n => !n.resolved).length ?? "–"}</b></button>
    <dialog ref={modal} className="pg-dialog" aria-labelledby="pg-title">
      <div className="pg-head"><h2 id="pg-title">{t("Misafir notları", "Guest feedback", "آراء الزبائن")}</h2>
        <button aria-label={t("Kapat", "Close", "إغلاق")} onClick={() => modal.current?.close()}>×</button></div>
      <p>{t("Yalnızca işletme sahibi ve yöneticiler görebilir.", "Only owners and managers can read these notes.", "للمالك والمديرين فقط.")}</p>
      {error && <p role="alert">{t("Bağlantıyı kontrol edin.", "Check your connection.", "تحقق من الاتصال.")}</p>}
      {items?.length === 0 && <p>{t("Henüz not yok.", "No notes yet.", "لا توجد ملاحظات بعد.")}</p>}
      {items?.map(n => <article key={n.id}>
        <strong>#{n.number} {n.branch} · {new Date(n.at).toLocaleString(lang)}</strong>
        <p dir="auto">{n.message}</p>
        {n.resolved ? <small>✓ {t("Çözüldü", "Resolved", "تم الحل")}</small> :
          <button disabled={pending} onClick={() => void resolve(n.id)}>{t("Çözüldü olarak işaretle", "Mark resolved", "تم الحل")}</button>}
      </article>)}
    </dialog>
  </>;
}

export function PagerBar({orders, view, manager}: {orders: Order[] | null; view: string; manager: boolean}) {
  const {t} = useLang();
  const last = useRef<Set<string> | null>(null);
  const sound = useRef<AudioContext | null>(null);
  const [enabled, enable] = useState(false);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => () => { void sound.current?.close(); }, []);
  useEffect(() => {
    if (!orders) return;
    const prev = last.current;
    last.current = new Set(orders.map(o => o.id));
    if (enabled && prev && sound.current && orders.some(o => !prev.has(o.id) &&
        o.status === "pending" && (!view || view === o.branch_id))) ping(sound.current);
  }, [orders, enabled, view]);
  async function toggle(){
    if (enabled) { enable(false); return; }
    try {
      const ctx = sound.current ??= new AudioContext();
      await ctx.resume();
      ping(ctx);
      enable(true);
      setBlocked(false);
    } catch { setBlocked(true); }
  }
  return <aside className="pg-bar">
    <button aria-pressed={enabled} onClick={() => void toggle()}>
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M5 11a7 7 0 1 1 14 0v4l2 3H3l2-3zM10 21h4M11 3h2" />
        {!enabled && <path d="m2 2 20 20" />}
      </svg>{enabled ? t("Sipariş sesi açık","Chime on","الصوت مفعّل") : t("Sipariş sesini aç","Enable order chime","تشغيل صوت الطلبات")}
    </button>
    {blocked && <span role="alert">{t("Ses açılamadı","Audio unavailable","الصوت غير متاح")}</span>}
    {manager && <Inbox />}
  </aside>;
}

export function RingHistory({order:o, now}: {order:Order; now:number}) {
  const { t, lang } = useLang();
  if (!o.ready_at || (o.status !== "ready" && o.status !== "collected")) return null;
  const responded = !!(o.customer_seen_at || o.customer_coming_at || o.completed_at);
  const attempts = (o.attempts ?? []).filter(n => n.kind === "order_ready");
  const failed = attempts.length > 0 && attempts.every(n => n.state === "failed" || n.state === "skipped");
  const due = o.retry_due_at ? Math.ceil((Date.parse(o.retry_due_at) - now) / 1000) : null;
  const call = !responded && (failed || (!o.scanned_at && !attempts.length) ||
    now - Date.parse(o.ring_requested_at || o.ready_at) >= (o.ring_requested_at ? 15000 : 90000) && !o.retry_due_at);
  const states: Record<string,string> = {
    sent: t("Servis kabul etti","Provider accepted","قبلت الخدمة الطلب"),
    failed: t("Gönderilemedi","Failed","تعذّر الإرسال"),
    skipped: t("Atlandı","Skipped","تم التجاوز"),
    pending: t("Sırada","Queued","في الانتظار"),
    attempted: t("Gönderim denendi","Attempted","تمت المحاولة"),
    waiting: t("İzin verildi","Opted in","تمت الموافقة"),
  };
  const events = [
    [o.scanned_at, t("QR okutuldu","QR scanned","تم المسح")],
    [o.near_at, t("Sıra yaklaştı","Near turn","اقترب الدور")],
    [o.ready_at, t("Hazır","Ready","جاهز")],
    [!attempts.length && !responded ? o.ready_at : null,
      o.scanned_at ? t("Yalnızca sipariş sayfası","Order page only","صفحة الطلب فقط") : t("Bağlı cihaz yok","No device connected","لا يوجد جهاز متصل")],
    [o.auto_ring_at, t("Otomatik tekrar","Automatic reminder","تذكير تلقائي")],
    [o.ring_requested_at !== o.auto_ring_at ? o.ring_requested_at : null,t("Tekrar çağrıldı","Rang again","إعادة التنبيه")],
    ...attempts.flatMap(n => [
      [n.at, n.channel + " · " + (n.sent ? states.attempted : states[n.state])],
      [n.sent, n.channel + " · " + states.sent],
    ]),
    [o.customer_seen_at,t("Görüldü","Seen","تمت المشاهدة")],
    [o.customer_coming_at,t("Geliyorum","Coming","في الطريق")],
    [o.completed_at,t("Teslim edildi","Collected","تم الاستلام")],
  ].filter((event): event is [string,string] => !!event[0]).sort((a,b) => Date.parse(a[0])-Date.parse(b[0]));
  return <div className="pg-status">
    {call && <strong role="status">{t("Numarayı seslenin","Call out the number","نادِ على الرقم")} · #{o.order_number}</strong>}
    {!responded && due != null && !call && <span>{t("Otomatik tekrar","Auto reminder","تذكير تلقائي")} · {Math.max(0,due)} {t("sn","s","ث")}</span>}
    {!responded && o.auto_ring_at && !call && <span>{t("Tekrar çağrıldı","Reminder attempted","أعيد التنبيه")}</span>}
    <details><summary>{t("Çağrı geçmişi","Alert history","سجل التنبيهات")}</summary>
      <ol>{events.map(([time,label],i) => <li key={i}><time>{new Date(time).toLocaleTimeString(lang,{hour12:false})}</time>{label}</li>)}</ol>
    </details>
  </div>;
}
