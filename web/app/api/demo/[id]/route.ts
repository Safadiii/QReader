import { getDemo } from "@/lib/demo-store";

const headers = { "Cache-Control": "no-store" };

/** Current state of a demo order. `?seen=1` (from the phone page) marks it as scanned. */
export async function GET(request: Request, ctx: RouteContext<"/api/demo/[id]">) {
  const { id } = await ctx.params;
  const o = getDemo(id);
  if (!o) return Response.json({ error: "gone" }, { status: 404, headers });
  if (new URL(request.url).searchParams.get("seen") === "1") o.seen = true;
  return Response.json({ num: o.num, shop: o.shop, ready: o.ready, seen: o.seen }, { headers });
}

/** The cashier's button: { ready: true | false }. */
export async function POST(request: Request, ctx: RouteContext<"/api/demo/[id]">) {
  const { id } = await ctx.params;
  const o = getDemo(id);
  if (!o) return Response.json({ error: "gone" }, { status: 404, headers });
  const body = await request.json().catch(() => null);
  o.ready = body?.ready !== false;
  return Response.json({ ready: o.ready }, { headers });
}
