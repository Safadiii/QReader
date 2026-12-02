import { backend } from "@/lib/backend";

const json = (body: unknown, status: number) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Asks for a sign-in code on WhatsApp: { phone }. Answers the same for every number. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const phone = String(body?.phone ?? "");
  if (!phone) return json({ error: "Enter your phone number." }, 422);

  let res: Response;
  try {
    res = await backend("/auth/code/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
  } catch {
    return json({ error: "Can't reach the server. Try again." }, 502);
  }
  if (res.status === 422) return json({ error: "Check the phone number." }, 422);
  if (res.status === 429) return json({ error: "Too many codes. Wait a little." }, 429);
  if (!res.ok) return json({ error: "Could not send the code." }, 502);
  return json({ sent: true }, 200);
}
