import { storeProxy } from "@/lib/store-proxy";

/** Recent phone orders with their money and refunds. */
export async function GET(request: Request) {
  return storeProxy(request, "manager", "/phone-orders");
}
