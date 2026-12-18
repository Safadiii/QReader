import { storeProxy } from "@/lib/store-proxy";

export async function GET(request: Request) {
  return storeProxy(request, "manager", "/discounts");
}

/** Make a code: { code, kind: "percent" | "fixed", value, min_cents, max_uses, expires_at }. */
export async function POST(request: Request) {
  const b = await request.json().catch(() => null);
  if (!b) return Response.json({ error: "Invalid request." }, { status: 422 });
  const num = (v: unknown) => Math.round(Number(v) || 0);
  return storeProxy(request, "manager", "/discounts", {
    method: "POST",
    body: {
      code: String(b.code ?? "").trim().slice(0, 24),
      kind: b.kind === "fixed" ? "fixed" : "percent",
      value: num(b.value),
      min_cents: Math.max(0, num(b.min_cents)),
      max_uses: b.max_uses ? Math.max(1, num(b.max_uses)) : null,
      expires_at: b.expires_at ? String(b.expires_at).slice(0, 40) : null,
      active: true,
    },
  });
}
