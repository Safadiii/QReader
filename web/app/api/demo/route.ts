import { backend, type BackendOrder, type BackendQr } from "@/lib/backend";
import { publicBaseUrl } from "@/lib/public-url";
import { clientKey, limiter } from "@/lib/ratelimit";

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const tooMany = limiter(10, 60 * 60 * 1000);

/**
 * A fresh sample order in the demo café, so App Review (and anyone trying alocup) can get a QR
 * code that always works. Only the café named in DEMO_STORE_ID is ever touched.
 */
export async function POST(request: Request) {
  const store = process.env.DEMO_STORE_ID;
  if (!store) return json({ error: "The demo is not switched on." }, 404);
  if (tooMany(clientKey(request))) return json({ error: "Too many demo orders. Try again later." }, 429);
  try {
    let order: BackendOrder | null = null;
    for (let i = 0; i < 5 && !order; i++) {
      const res = await backend("/orders/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ store_id: store, order_number: 100 + Math.floor(Math.random() * 900) }),
      });
      if (res.ok) order = (await res.json()) as BackendOrder;
      else if (res.status !== 409 && res.status !== 400) return json({ error: "Could not create the demo order." }, 502);
    }
    if (!order) return json({ error: "Could not create the demo order." }, 502);

    const qrRes = await backend(`/orders/${order.id}/qr`, { method: "POST" });
    if (!qrRes.ok) return json({ error: "Could not create the QR code." }, 502);
    const qr = (await qrRes.json()) as BackendQr;
    const token = decodeURIComponent(qr.tracking_url.split("/").pop() ?? "");
    const base = publicBaseUrl(request);
    return json({
      id: order.id,
      number: order.order_number,
      trackingUrl: base ? `${base}/track/${encodeURIComponent(token)}` : qr.tracking_url,
    });
  } catch {
    return json({ error: "Backend unreachable." }, 502);
  }
}
