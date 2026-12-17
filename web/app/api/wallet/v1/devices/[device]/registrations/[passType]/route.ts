import { backend } from "@/lib/backend";

const headers = { "Cache-Control": "no-store" };

/**
 * Apple Wallet: "which of my passes changed since <tag>?" The phone sends no token here (it has no pass
 * in hand), so this answers only with serial numbers, which say nothing without each pass's own token.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/wallet/v1/devices/[device]/registrations/[passType]">) {
  const { device, passType } = await ctx.params;
  const since = new URL(request.url).searchParams.get("passesUpdatedSince");
  const query = since && Number.isFinite(Number(since)) ? `?since=${Number(since)}` : "";
  try {
    const res = await backend(`/wallet/devices/${encodeURIComponent(device)}/${encodeURIComponent(passType)}${query}`);
    if (!res.ok) return new Response(null, { status: 502, headers });
    const { serials, tag } = await res.json();
    if (!serials.length) return new Response(null, { status: 204, headers });
    return Response.json({ serialNumbers: serials, lastUpdated: String(tag) }, { headers });
  } catch {
    return new Response(null, { status: 502, headers });
  }
}
