import { staffAtLeast } from "@/lib/backend";
import { AiNotConfigured, askClaude, type AiMessage } from "@/lib/ai";
import { clientKey, limiter } from "@/lib/ratelimit";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const tooMany = limiter(30, 60_000);

const SYSTEM = `You are the QReader setup assistant inside the café owner's dashboard. QReader lets customers scan a QR code on their receipt, sit anywhere, and get their phone to ring when the order is ready. No app to install.

Help the owner connect, set up and launch QReader for their own venue. What the dashboard really has today (only mention these):
- Orders (home): take an order by typing the number, press Start, then Mark ready (the customer's phone rings), then Collected. Search by order number; average prep time is shown at the top.
- Screens: links for the iPad customer screen (QR), the TV waiting screen, a printable QR poster, and the kitchen screen.
- Analytics: orders, average prep time, busy hours, CSV download. Managers and owners only.
- Team: the owner adds members with a phone number; roles are Owner, Manager and Staff. Staff only work the orders.
- Order page: pick a theme or colours, upload a logo, background and banner, add links. There is an AI designer that suggests colours from a description.
- Branches: add each location with its name and how customers are served there (cashier number, a queue QR at reception, or WhatsApp). Each branch has its own customer QR code and its own iPad / TV screens that show only that branch's orders.
- Extra features: digital menu (add sections and items by hand, or photograph the menu and let the AI fill it in), loyalty stamp card, ordering from the phone (collect, car, table).
- Settings: venue name, language, alert sound and text, rating and Google review link.

Not available yet, say so plainly if asked: online billing and plan upgrades, and sending the tracking link over WhatsApp automatically (the owner sends it by hand).

A good launch order: 1) Settings: name and language. 2) Order page: look and logo. 3) Extra features: menu and loyalty if wanted. 4) Team: add staff. 5) Branches (if several locations) and Screens: print the QR poster or open the iPad/TV screens. 6) Place a test order and mark it ready on your own phone.

Reply in the language the owner writes in (Turkish by default). Be short and concrete: name the page and the button. Never invent features, prices or settings.`;

/** Chat with the setup assistant. Managers and owners only. */
export async function POST(request: Request) {
  const auth = await staffAtLeast(request, "manager");
  if ("denied" in auth) return auth.denied;
  if (tooMany(`${auth.member.userId}:${clientKey(request)}`)) return json({ error: "Too many questions. Wait a moment." }, 429);

  const body = (await request.json().catch(() => null)) as { messages?: { role?: string; content?: string }[] } | null;
  const messages: AiMessage[] = (body?.messages ?? [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-12)
    .map((m) => ({ role: m.role as "user" | "assistant", content: (m.content as string).slice(0, 2000) }));
  if (messages.length === 0 || messages[messages.length - 1].role !== "user") return json({ error: "Ask a question first." }, 400);

  try {
    return json({ reply: await askClaude({ system: SYSTEM, messages, maxTokens: 700 }) });
  } catch (e) {
    if (e instanceof AiNotConfigured) return json({ error: "not_configured" }, 503);
    return json({ error: "The assistant could not answer. Try again." }, 502);
  }
}
