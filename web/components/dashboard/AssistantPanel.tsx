"use client";

import { useEffect, useRef, useState } from "react";
import "./ai.css";
import { useLang } from "@/lib/i18n";

type Msg = { role: "user" | "assistant"; content: string };

/** A floating setup assistant. Opens from the button, or from anywhere with a "qr-open-assistant" event. */
export function AssistantPanel() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener("qr-open-assistant", on);
    return () => window.removeEventListener("qr-open-assistant", on);
  }, []);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [msgs, busy, open]);

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: question }];
    setMsgs(next);
    setText("");
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) setMsgs([...next, { role: "assistant", content: body.reply }]);
      else if (body.error === "not_configured")
        setNote(t("Yapay zekâ henüz bağlı değil. Sunucuya ANTHROPIC_API_KEY eklenince çalışır.", "The AI isn't connected yet. It works once ANTHROPIC_API_KEY is set on the server."));
      else setNote(body.error ?? t("Cevap alınamadı.", "Could not get an answer."));
    } catch {
      setNote(t("Sunucuya ulaşılamıyor.", "Can't reach the server."));
    }
    setBusy(false);
  };

  const ideas = [
    t("Mekanımı nasıl kurarım?", "How do I set up my venue?"),
    t("Menümü nasıl eklerim?", "How do I add my menu?"),
    t("QR afişini nasıl yazdırırım?", "How do I print the QR poster?"),
  ];

  return (
    <>
      <button className="ai-fab" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={t("Yapay zekâ yardımcı", "AI assistant")}>
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z" />
        </svg>
        <span>{t("Yardımcı", "Assistant")}</span>
      </button>
      {open && (
        <section className="ai-panel" role="dialog" aria-label={t("Kurulum yardımcısı", "Setup assistant")}>
          <header>
            <div>
              <b>{t("Kurulum yardımcısı", "Setup assistant")}</b>
              <small>{t("Mekanını kurmana, bağlamana ve yayına almana yardım eder.", "Helps you set up, connect and launch your venue.")}</small>
            </div>
            <button onClick={() => setOpen(false)} aria-label={t("Kapat", "Close")}>×</button>
          </header>
          <div className="ai-log">
            {msgs.length === 0 && (
              <div className="ai-ideas">
                <p>{t("Bir şey sor ya da seç:", "Ask something, or pick one:")}</p>
                {ideas.map((q) => (
                  <button key={q} onClick={() => void ask(q)}>{q}</button>
                ))}
              </div>
            )}
            {msgs.map((m, i) => (
              <p key={i} className="ai-msg" data-role={m.role}>{m.content}</p>
            ))}
            {busy && <p className="ai-msg" data-role="assistant" data-typing>…</p>}
            {note && <p className="ai-note">{note}</p>}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); void ask(text); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t("Sorunu yaz…", "Type your question…")} maxLength={500} aria-label={t("Sorunu yaz", "Type your question")} />
            <button disabled={busy || !text.trim()}>{t("Gönder", "Send")}</button>
          </form>
        </section>
      )}
    </>
  );
}
