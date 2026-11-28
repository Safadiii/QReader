import { storeProxy } from "@/lib/store-proxy";

/** This store's plan right now (trial, given or paid), what it includes, and what it has used. */
export async function GET(request: Request) {
  return storeProxy(request, "staff", "/plan");
}
