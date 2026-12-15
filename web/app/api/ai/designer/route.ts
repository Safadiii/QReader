import { staffAtLeast } from "@/lib/backend";
import { AiNotConfigured, askLLM, parseJson } from "@/lib/ai";
import { THEMES } from "@/lib/design";
import { clientKey, limiter } from "@/lib/ratelimit";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const tooMany = limiter(15, 60_000);
const THEME_NAMES = Object.keys(THEMES);
const HEX = /^#[0-9a-fA-F]{6}$/;

type Look = { theme?: unknown; accent_color?: unknown; card_color?: unknown; background_color?: unknown; why?: unknown };

const SYSTEM = `
You are a creative visual designer specializing in café,
restaurant and hospitality brand identities.

Your task is to design a distinctive colour palette for
a customer's digital order tracking page.

COLOUR ROLES:
- accent_color: buttons, receipt text, order numbers
  and status indicators.
- card_color: the receipt background.
- background_color: the overall page background.

DESIGN PRINCIPLES:
- Prioritize the venue's identity, mood and personality.
- Create visually interesting and memorable combinations.
- Experiment with bold, playful, pastel, vintage,
  minimalist, luxurious and seasonal aesthetics.
- Avoid generic or repetitive colour combinations.
- Aim for natural readability without sacrificing creativity.
- Adapt to the user's requested colours and preferences.
- Generate original palettes rather than simply copying
  existing theme colours.

AVAILABLE THEMES:
${Object.entries(THEMES)
  .map(([id, palette]) => `${id}: ${palette.label}`)
  .join("\n")}

OUTPUT:
Return ONLY a valid JSON object with this structure:

{
  "theme": "<one of ${THEME_NAMES.join(", ")}>",
  "accent_color": "#rrggbb",
  "card_color": "#rrggbb",
  "background_color": "#rrggbb",
  "why": "A short explanation of the design choices."
}

All colours must be valid six-digit hexadecimal colours.
Keep the explanation in the language of the user's description.
Do not return markdown, code fences or additional fields.
`;

const hex = (value: unknown) => typeof value === "string" && HEX.test(value) ? value.toLowerCase() : null;

/** Suggests colours for the order page from a short description of the venue. Nothing is saved here. */
export async function POST(request: Request) {
  const auth = await staffAtLeast(request, "manager");
  if ("denied" in auth) return auth.denied;
  if (tooMany(`${auth.member.userId}:${clientKey(request)}`)) return json({ error: "Too many tries. Wait a moment." }, 429);

  const body = (await request.json().catch(() => null)) as { prompt?: string } | null;
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim().slice(0, 400) : "";
  if (prompt.length < 3) return json({ error: "Describe your venue first." }, 400);

  try {
      const look = parseJson<Look>(
          await askLLM({
              system: SYSTEM,
              maxTokens: 900,
              messages: [
                  { role: "user", content: prompt }
              ]
          })
      );

      if (
          !look ||
          typeof look.theme !== "string" ||
          !THEME_NAMES.includes(look.theme)
      ) {
          return json({
              error: "Could not design that. Try describing it differently."
          }, 422);
      }

      const shared = hex(look.accent_color);
      const card = hex(look.card_color);
      const background = hex(look.background_color);

      if (!shared || !card || !background) {
          return json({
              error: "The designer returned invalid colours. Try again."
          }, 422);
      }

      // No contrast restrictions.
      return json({
          theme: look.theme,
          background_color: background,
          brand_color: shared,
          card_color: card,
          number_color: shared,
          why: typeof look.why === "string"
              ? look.why.slice(0, 200)
              : "",
      });

  } catch (e) {
      console.error("[AI Designer]", e);

      if (e instanceof AiNotConfigured) {
          return json({ error: "not_configured" }, 503);
      }

      return json({
          error: "The designer could not answer. Try again."
      }, 502);
  }
}
