import { loyaltyProxy } from "@/lib/loyalty-proxy";
export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json") || request.headers.get("sec-fetch-site")==="cross-site") return new Response(null,{status:403});
  return loyaltyProxy(request, "manager", "/club", {
    method: "POST",
    body: await request.json(),
  });
}
