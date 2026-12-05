import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { Archivo, Cairo, Geist } from "next/font/google";
import { HOME_LANG_COOKIE, isHomeLang, type HomeLang } from "./copy";
import { LEGAL, LEGAL_UPDATED_LABEL, type LegalDoc } from "./legal";
import { SiteFooter } from "./SiteFooter";
import { L } from "./marks";
import "./alocup.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin", "latin-ext"], axes: ["wdth"] });
const geist = Geist({ variable: "--font-geist", subsets: ["latin", "latin-ext"] });
const cairo = Cairo({ variable: "--font-cairo", subsets: ["arabic", "latin"], weight: ["400", "600", "800", "900"] });

const HOME_LABEL: Record<HomeLang, string> = { tr: "Ana sayfa", en: "Home", ar: "الرئيسية" };

/** Same pick as the home page: the visitor's cookie, else the browser language we speak, else Turkish. */
async function pageLang(): Promise<HomeLang> {
  const saved = (await cookies()).get(HOME_LANG_COOKIE)?.value;
  if (isHomeLang(saved)) return saved;
  const accept = (await headers()).get("accept-language") ?? "";
  for (const part of accept.split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isHomeLang(code)) return code;
  }
  return "tr";
}

export async function legalMetadata(doc: LegalDoc): Promise<Metadata> {
  const text = LEGAL[doc][await pageLang()];
  return { title: `${text.title} · alocup`, description: text.intro };
}

export async function LegalPage({ doc }: { doc: LegalDoc }) {
  const lang = await pageLang();
  const text = LEGAL[doc][lang];
  return (
    <div className={`${archivo.variable} ${geist.variable} ${cairo.variable}`} style={{ display: "contents" }}>
      <div className="alo-site" lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} data-lang={lang}>
        <header className="nav">
          <div className="wrap">
            <a className="brand" href="/" aria-label="alocup">
              <svg className="logo" viewBox="0 0 1572 252" aria-hidden="true">
                <g fill="currentColor">
                  <path fillRule="evenodd" transform="translate(0 4)" d={L.A} />
                  <path transform="translate(294 4)" d={L.L} />
                  <path transform="translate(498 4)" d={L.O} />
                  <path transform="translate(792 4)" d={L.C} />
                  <path transform="translate(1086 4)" d={L.U} />
                  <path transform="translate(1340 4)" d={L.P} />
                </g>
              </svg>
            </a>
            <div className="nav-end">
              <a className="btn sm" href="/">{HOME_LABEL[lang]}</a>
            </div>
          </div>
        </header>

        <main className="legal">
          <div className="wrap">
            <article>
              <span className="eyebrow">{LEGAL_UPDATED_LABEL[lang]}</span>
              <h1>{text.title}</h1>
              <p className="lead">{text.intro}</p>
              {text.sections.map((s) => (
                <section key={s.h}>
                  <h2>{s.h}</h2>
                  {s.p.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </section>
              ))}
            </article>
          </div>
        </main>

        <SiteFooter lang={lang} />
      </div>
    </div>
  );
}
