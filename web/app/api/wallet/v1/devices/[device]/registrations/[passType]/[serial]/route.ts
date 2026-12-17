import { backend } from "@/lib/backend";
import { passTokenOk } from "@/lib/wallet";

const headers = { "Cache-Control": "no-store" };
type Ctx = RouteContext<"/api/wallet/v1/devices/[device]/registrations/[passType]/[serial]">;

/** Apple Wallet: a phone saved this pass and gives us its push token. */
export async function POST(request: Request, ctx: Ctx) {
  const { device, passType, serial } = await ctx.params;
  if (!passTokenOk(request, serial)) return new Response(null, { status: 401, headers });
  const body = await request.json().catch(() => null);
  const pushToken = typeof body?.pushToken === "string" ? body.pushToken : "";
  if (!pushToken) return new Response(null, { status: 400, headers });
  try {
    const res = await backend("/wallet/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ device, pass_type: passType, serial, push_token: pushToken }),
    });
    if (!res.ok) return new Response(null, { status: 502, headers });
    const { created } = await res.json();
    return new Response(null, { status: created ? 201 : 200, headers });
  } catch {
    return new Response(null, { status: 502, headers });
  }
}

/** Apple Wallet: the phone removed the pass. */
export async function DELETE(request: Request, ctx: Ctx) {
  const { device, passType, serial } = await ctx.params;
  if (!passTokenOk(request, serial)) return new Response(null, { status: 401, headers });
  try {
    await backend("/wallet/unregister", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ device, pass_type: passType, serial, push_token: "-" }),
    });
  } catch {
    /* Apple retries */
  }
  return new Response(null, { status: 200, headers });
}
