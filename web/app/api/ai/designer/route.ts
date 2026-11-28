import { staffAtLeast } from "@/lib/backend";
import { AiNotConfigured, askClaude, parseJson } from "@/lib/ai";
import { clientKey, limiter } from "@/lib/ratelimit";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const tooMany = limiter(15, 60_000);
const THEMES = ["alocup", "graphite", "amber", "espresso", "ocean", "forest", "plum", "wine", "paper"];
const HEX = /^#[0-9a-fA-F]{6}$/;

type Look = { theme?: string; brand_color?: string; card_color?: string; number_color?: string; why?: string };

const SYSTEM = `You pick a look for the page a customer sees after scanning a café's QR code.
Return ONLY JSON: {"theme": one of ${THEMES.join(", ")}, "brand_color": "#rrggbb", "card_color": "#rrggbb", "number_color": "#rrggbb", "why": one short sentence}.
- theme sets the dark or light background. brand_color is the accent (buttons, highlights). card_color is the receipt paper. number_color is the big order number printed on it.
- The order number must be easy to read on the card (strong contrast). Match the venue's mood. Keep "why" in the language of the description.`;

/** Suggests colours for the order page from a short description of the venue. Nothing is saved here. */
export async function POST(request: Request) {
  const auth = await staffAtLeast(request, "manager");
  if ("denied" in auth) return auth.denied;
  if (tooMany(`${auth.member.userId}:${clientKey(request)}`)) return json({ error: "Too many tries. Wait a moment." }, 429);

  const body = (await request.json().catch(() => null)) as { prompt?: string } | null;
  const prompt = (body?.prompt ?? "").trim().slice(0, 400);
  if (prompt.length < 3) return json({ error: "Describe your venue first." }, 400);

  try {
    const look = parseJson<Look>(await askClaude({ system: SYSTEM, maxTokens: 300, messages: [{ role: "user", content: prompt }] }));
    if (!look || !look.theme || !THEMES.includes(look.theme)) return json({ error: "Could not design that. Try describing it differently." }, 422);
    const ok = (c?: string) => (c && HEX.test(c) ? c.toLowerCase() : null);
    return json({
      theme: look.theme,
      brand_color: ok(look.brand_color),
      card_color: ok(look.card_color),
      number_color: ok(look.number_color),
      why: String(look.why ?? "").slice(0, 200),
    });
  } catch (e) {
    if (e instanceof AiNotConfigured) return json({ error: "not_configured" }, 503);
    return json({ error: "The designer could not answer. Try again." }, 502);
  }
}
