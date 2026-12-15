import { backend } from "@/lib/backend";
import { loadWaiting } from "@/lib/screen-data";

/** Return only the saved venue language alongside the board on initial load. */
export async function loadWaitingWithSettings(
  storeId: string,
  request: Request,
  branch: string | null = null,
) {
  // Normal order polls are unchanged and do not fetch settings.
  const response = await loadWaiting(storeId, branch);
  if (!response.ok || new URL(request.url).searchParams.get("include_language") !== "1") {
    return response;
  }

  const unavailable = () => Response.json(
    { error: "Could not load venue language settings." },
    { status: 502, headers: { "Cache-Control": "no-store" } },
  );

  try {
    // The caller has already resolved the authorized store; never accept a
    // store ID supplied by the browser for this settings request.
    const settings = await backend(`/stores/${storeId}/settings`);
    if (!settings.ok) return unavailable();
    const body = await settings.json();
    const language: unknown = body?.default_language;
    if (language !== "tr" && language !== "en" && language !== "ar") {
      return unavailable();
    }
    const board = await response.json();
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.delete("content-encoding");
    headers.set("Cache-Control", "no-store");
    return Response.json({ ...board, default_language: language }, {
      status: response.status,
      headers,
    });
  } catch {
    return unavailable();
  }
}
