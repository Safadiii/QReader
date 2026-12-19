import { backend, staffAtLeast } from "@/lib/backend";
import { problem } from "@/lib/problem";

const json = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });

export async function GET(request: Request) {
  const auth = await staffAtLeast(request, "manager");
  if ("denied" in auth) return auth.denied;
  const params = new URLSearchParams({
    store_id: auth.member.storeId,
    actor_id: auth.member.userId,
  });
  const query = new URL(request.url).searchParams;
  for (const key of [
    "days",
    "start",
    "end",
    "branch",
    "channel",
    "page",
    "status",
    "receipts",
  ]) {
    const value = query.get(key);
    if (value) params.set(key, value);
  }
  try {
    const res = await backend("/orders/reports?" + params);
    if (!res.ok)
      return json(
        { error: await problem(res) },
        [402, 403, 404, 422].includes(res.status) ? res.status : 502,
      );
    if (res.headers.get("content-type")?.startsWith("text/csv")) {
      return new Response(res.body, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Cache-Control": "private, no-store",
          "Content-Disposition": 'attachment; filename="Alocup-orders.csv"',
        },
      });
    }
    return json(await res.json());
  } catch {
    return json({ error: "Report unavailable." }, 502);
  }
}
