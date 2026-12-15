import "server-only";

/** Central inference client. All credentials stay on the server. */
export class AiNotConfigured extends Error {
  constructor() {
    super("The AI is not connected yet.");
  }
}

// Preserve the existing caller format, including image inputs.
export type AiContent =
  | string
  | ({ type: "text"; text: string } | { type: "image"; source: { type: "base64"; media_type: string; data: string } })[];
export type AiMessage = { role: "user" | "assistant"; content: AiContent };
type AiOptions = { system: string; messages: AiMessage[]; maxTokens?: number };

function toNimContent(content: AiContent) {
  if (typeof content === "string") return content;
  return content.map((part) => part.type === "text" ? part : {
    type: "image_url" as const,
    image_url: { url: `data:${part.source.media_type};base64,${part.source.data}` },
  });
}

export async function askLLM(opts: AiOptions): Promise<string> {
  const endpoint = process.env.NIM_ENDPOINT?.trim();
  const model = process.env.NIM_MODEL?.trim();
  const key = process.env.NVIDIA_API_KEY?.trim();
  if (!endpoint || !model) throw new AiNotConfigured();
  const url = new URL(endpoint);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error("Invalid NIM endpoint.");
  // Accept either the NIM base URL or the full chat completions endpoint.
  url.pathname = url.pathname.replace(/\/+$/, "");
  if (!url.pathname.endsWith("/chat/completions")) url.pathname += "/chat/completions";
  if (url.hostname === "integrate.api.nvidia.com" && !key) throw new AiNotConfigured();
  if (key && url.protocol !== "https:" && !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
    throw new Error("Use HTTPS for authenticated non-local NIM endpoints.");
  }
  const debug = process.env.NIM_DEBUG === "true";
  const started = Date.now();
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
  if (key) headers.Authorization = `Bearer ${key}`;
  if (debug) console.info("[NIM] request", { endpoint: `${url.origin}${url.pathname}`, model });

  try {
    const res = await fetch(url.toString(), {
      method: "POST",
      headers,
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: opts.system },
          ...opts.messages.map(({ role, content }) => ({ role, content: toNimContent(content) })),
        ],
        temperature: 0.7,
        top_p: 0.95,
        max_tokens: opts.maxTokens ?? 900,
        ...(model === "nvidia/nemotron-3.5-lightning-30b-a3b" ? {
          chat_template_kwargs: { enable_thinking: false },
        } : {}),
        stream: false,
      }),
      signal: AbortSignal.timeout(60_000),
      redirect: "error",
      cache: "no-store",
    });
    if (debug) console.info("[NIM] response", { model, status: res.status, durationMs: Date.now() - started });
    if (!res.ok) throw new Error(`NIM request failed (${res.status}).`);
    const data = await res.json() as { choices?: { message?: { content?: string | null }; finish_reason?: string }[] };
    const choice = data.choices?.[0];
    const content = choice?.message?.content;
    if (choice?.finish_reason === "length") throw new Error("NIM output was truncated; increase maxTokens.");
    if (typeof content !== "string" || !content.trim()) throw new Error("NIM returned no text.");
    return content.trim();
  } catch (error) {
    if (debug) console.error("[NIM] failed", { model, durationMs: Date.now() - started, errorType: error instanceof Error ? error.name : "Unknown" });
    throw error;
  }
}

/** Compatibility alias for existing AI routes. Uses NIM, never Anthropic. */
export const askClaude = askLLM;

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
