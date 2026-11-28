import { storeProxy } from "@/lib/store-proxy";

const PLANS = new Set(["basic", "pro", "custom"]);

/**
 * The owner asks for a plan: { plan }. Online payment is not connected yet, so this only records
 * the request for the alocup team; nothing is unlocked until an admin (or a verified payment) sets it.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!PLANS.has(body?.plan)) return Response.json({ error: "Pick a plan." }, { status: 422 });
  return storeProxy(request, "owner", "/plan/request", { method: "POST", body: { plan: body.plan } });
}

export async function DELETE(request: Request) {
  return storeProxy(request, "owner", "/plan/request", { method: "DELETE" });
}
