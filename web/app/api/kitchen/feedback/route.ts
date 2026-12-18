import { backend, isUuid, staffAtLeast } from "@/lib/backend";

async function handle(request: Request) {
  const auth = await staffAtLeast(request, "manager");
  if ("denied" in auth) return auth.denied;
  const { storeId, userId } = auth.member;
  const resolve = request.method === "POST";
  const id = resolve ? (await request.json().catch(() => null))?.id : "";
  if (resolve && (typeof id !== "string" || !isUuid(id))) return new Response(null, { status: 422 });
  try {
    const path = resolve ? "/" + id : "";
    const result = await backend("/pager/feedback" + path + "?store_id=" + storeId + "&actor_id=" + userId,
      { method: request.method });
    return Response.json(await result.json(), { status: result.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return new Response(null, { status: 502 });
  }
}
export { handle as GET, handle as POST };
