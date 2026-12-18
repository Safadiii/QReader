import { loyaltyProxy } from "@/lib/loyalty-proxy";
export async function POST(request: Request) {
  return loyaltyProxy(request, "manager", "/club", {
    method: "POST",
    body: await request.json(),
  });
}
