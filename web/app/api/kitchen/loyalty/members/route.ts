import { loyaltyProxy } from "@/lib/loyalty-proxy";

export async function GET(request: Request) {
  return loyaltyProxy(request, "manager", "/members");
}
