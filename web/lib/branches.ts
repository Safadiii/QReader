import "server-only";
import { publicBaseUrl } from "@/lib/public-url";

export type BackendDevice = { id: string; name: string; kind: "display" | "waiting"; token: string };
export type BackendBranch = {
  id: string;
  name: string;
  mode: "cashier" | "queue" | "whatsapp";
  whatsapp_number: string | null;
  token: string;
  is_active: boolean;
  created_at: string;
  devices: BackendDevice[];
};

/** Adds the links a person actually opens or prints. On a dev machine "localhost" means the device itself. */
export function withLinks(branch: BackendBranch, request: Request) {
  const base = publicBaseUrl(request) ?? new URL(request.url).origin;
  return {
    ...branch,
    queueUrl: `${base}/queue/${branch.token}`,
    devices: branch.devices.map((d) => ({ ...d, url: `${base}/screen/${d.token}` })),
  };
}
