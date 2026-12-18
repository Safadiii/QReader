import { createHmac, timingSafeEqual } from "node:crypto";
import { backend } from "@/lib/backend";

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const verify = process.env.PAGER_WA_VERIFY_TOKEN;
  if (!verify || params.get("hub.mode") !== "subscribe" || params.get("hub.verify_token") !== verify)
    return new Response(null, { status: 403 });
  return new Response(params.get("hub.challenge"), { headers: { "Content-Type": "text/plain" } });
}

export async function POST(request: Request) {
  const secret = process.env.PAGER_WA_APP_SECRET;
  const sender = process.env.PAGER_WA_SENDER_ID;
  if (!secret || !sender) return new Response(null, { status: 404 });
  const payload = await request.text();
  const signature = Buffer.from(request.headers.get("x-hub-signature-256") || "");
  const expected = Buffer.from("sha256=" + createHmac("sha256", secret).update(payload).digest("hex"));
  if (signature.length !== expected.length || !timingSafeEqual(signature, expected))
    return new Response(null, { status: 403 });
  try {
    for (const entry of JSON.parse(payload).entry ?? []) {
      for (const { value } of entry.changes ?? []) {
        if (value?.metadata?.phone_number_id !== sender) continue;
        for (const m of value.messages ?? []) {
          if (m.type !== "text" || !(Math.abs(Date.now() / 1000 - Number(m.timestamp)) < 600)) continue;
          const match = m.text?.body?.trim().match(/^Siparişim hazır olunca bana bir kez haber ver \/ Notify me once when ready ALO ([0-9a-f-]{36}) ([0-9a-f]{24})$/u);
          if (!match) continue;
          const result = await backend("/pager/opt-in", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ order_id: match[1], code: match[2], phone: m.from }),
          });
          if (result.status >= 500) return new Response(null, { status: 503 });
        }
      }
    }
    return Response.json({ ok: true });
  } catch {
    return new Response(null, { status: 503 });
  }
}
