import "server-only";

/** The one place the dashboard talks to the AI. The key stays on the server; browsers never see it. */
const MODEL = "claude-sonnet-5-5";
const ENDPOINT = "https://api.anthropic.com/v1/messages";

/** Thrown when ANTHROPIC_API_KEY is not set, so the UI can say "not connected yet" instead of failing. */
export class AiNotConfigured extends Error {
  constructor() {
    super("The AI is not connected yet.");
  }
}

export type AiContent =
  | string
  | ({ type: "text"; text: string } | { type: "image"; source: { type: "base64"; media_type: string; data: string } })[];
export type AiMessage = { role: "user" | "assistant"; content: AiContent };

export async function askClaude(opts: { system: string; messages: AiMessage[]; maxTokens?: number }): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new AiNotConfigured();
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: MODEL, max_tokens: opts.maxTokens ?? 900, system: opts.system, messages: opts.messages }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`AI request failed (${res.status}).`);
  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  return (data.content ?? []).filter((b) => b.type === "text").map((b) => b.text ?? "").join("").trim();
}

/** Pulls the first {...} or [...] out of a model reply and parses it. */
export function parseJson<T>(text: string): T | null {
  const m = text.match(/[\[{][\s\S]*[\]}]/);
  if (!m) return null;
  try {
    return JSON.parse(m[0]) as T;
  } catch {
    return null;
  }
}
