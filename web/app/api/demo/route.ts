import { clientKey, limiter } from "@/lib/ratelimit";
import { createDemo } from "@/lib/demo-store";

const tooMany = limiter(40, 10 * 60 * 1000);

/** Try-it demo: create a throwaway order. */
export async function POST(request: Request) {
  if (tooMany(clientKey(request))) return Response.json({ error: "slow down" }, { status: 429 });
  const body = await request.json().catch(() => null);
  const shop = String(body?.shop ?? "").trim().slice(0, 24) || "QReader";
  const o = createDemo(shop);
  return Response.json({ id: o.id, num: o.num, shop: o.shop }, { headers: { "Cache-Control": "no-store" } });
}
