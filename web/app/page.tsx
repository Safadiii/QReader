import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies, headers } from "next/headers";
import { Archivo, Cairo, Geist } from "next/font/google";
import { AlocupHome } from "@/components/site/alocup/AlocupHome";
import { HOME_COPY, HOME_LANG_COOKIE, isHomeLang, type HomeLang } from "@/components/site/alocup/copy";

// Archivo with its width axis gives the wide, heavy headline cut that sits next to the ALO/CUP mark.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
});

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin", "latin-ext"],
});

// Arabic: Cairo carries the same heavy, rounded weight as the Latin headlines.
const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "800", "900"],
});

/** The visitor's pick (cookie), else the browser's first language we speak, else Turkish. */
async function homeLang(): Promise<HomeLang> {
  const saved = (await cookies()).get(HOME_LANG_COOKIE)?.value;
  if (isHomeLang(saved)) return saved;
  const accept = (await headers()).get("accept-language") ?? "";
  for (const part of accept.split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isHomeLang(code)) return code;
  }
  return "tr";
}

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = HOME_COPY[await homeLang()];
  return { title: meta.title, description: meta.description };
}

async function LocalizedHome() {
  const lang = await homeLang();
  return <AlocupHome key={lang} lang={lang} />;
}

export default function Home() {
  return (
    <div className={`${archivo.variable} ${geist.variable} ${cairo.variable}`} style={{ display: "contents" }}>
      <Suspense fallback={<div style={{ flex: 1, background: "#421d2c" }} />}>
        <LocalizedHome />
      </Suspense>
    </div>
  );
}
