import "server-only";
import { cookies } from "next/headers";
import { COPY, LANG_COOKIE, isLang, type Lang } from "./site-copy";

/** The visitor's language: their saved pick, else Turkish. */
export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(v) ? v : "tr";
}
export { COPY };
