import { Suspense, type ReactNode } from "react";
import { SiteProvider } from "./LangContext";
import { siteFonts } from "./fonts";
import { getLang } from "@/lib/site-lang";

async function Inner({ children }: { children: ReactNode }) {
  return (
    <SiteProvider initial={await getLang()}>
      <div className={`mk ${siteFonts}`}>{children}</div>
    </SiteProvider>
  );
}

/** Reads the visitor's saved language (cookie) at request time, Turkish if none. Also wraps the page in the site's look. */
export function LangShell({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className={`mk ${siteFonts}`} style={{ minHeight: "100dvh" }} />}>
      <Inner>{children}</Inner>
    </Suspense>
  );
}
