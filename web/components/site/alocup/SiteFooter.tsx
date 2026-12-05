import { SOCIAL, SUPPORT, waHref } from "@/lib/site";
import { HOME_COPY, type HomeLang } from "./copy";
import { L } from "./marks";

const Instagram = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const TikTok = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
    <path d="M16.6 3c.3 2.4 1.7 3.9 4 4.1v3.1c-1.4.1-2.7-.3-4-1.1v5.6c0 3.5-2.4 5.8-5.6 5.8-3 0-5.5-2.3-5.5-5.4 0-3.3 2.7-5.7 6-5.3v3.2c-1.6-.4-2.9.6-2.9 2.1 0 1.2.9 2.1 2.1 2.1 1.3 0 2.1-.9 2.1-2.4V3h3.8z" />
  </svg>
);

/** Shared by the home page and the legal pages. Server-rendered; every word comes from copy.ts. */
export function SiteFooter({ lang }: { lang: HomeLang }) {
  const f = HOME_COPY[lang].foot;
  const wa = waHref(f.waMsg);
  const social = [
    { id: "instagram", name: "Instagram", href: SOCIAL.instagram, icon: <Instagram /> },
    { id: "tiktok", name: "TikTok", href: SOCIAL.tiktok, icon: <TikTok /> },
  ];
  return (
    <footer>
      <div className="wrap">
        <div className="foot-grid">
          <div className="foot-brand">
            <svg className="bigmark" viewBox="0 -4 780 540" role="img" aria-label="alocup">
              <g fill="currentColor">
                <path fillRule="evenodd" transform="translate(0 4)" d={L.A} />
                <path transform="translate(294 4)" d={L.L} />
                <path transform="translate(498 4)" d={L.O} />
                <path transform="translate(0 290)" d={L.C} />
                <path transform="translate(294 290)" d={L.U} />
                <path transform="translate(548 290)" d={L.P} />
              </g>
            </svg>
            <p>{f.blurb}</p>
            <div className="socials" role="group" aria-label={f.follow}>
              {social.map((s) => (
                <a key={s.id} className="soc" aria-label={s.name} {...(s.href ? { href: s.href, target: "_blank", rel: "noopener noreferrer" } : {})}>
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          <nav className="foot-col" aria-label={f.product}>
            <h3>{f.product}</h3>
            <a href="/#how">{f.how}</a>
            <a href="/#order">{f.order}</a>
            <a href="/#menu">{f.menu}</a>
            <a href="/#loyalty">{f.loyalty}</a>
            <a href="/#pricing">{f.pricing}</a>
          </nav>

          <nav className="foot-col" aria-label={f.company}>
            <h3>{f.company}</h3>
            <a href={wa ?? `mailto:${SUPPORT.email}`} {...(wa ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{f.contact}</a>
            <a href="/#demo">{f.demo}</a>
            <a href="/login">{f.login}</a>
            <a href="/dashboard">{f.dashboard}</a>
          </nav>

          <nav className="foot-col" aria-label={f.legal}>
            <h3>{f.legal}</h3>
            <a href="/privacy">{f.privacy}</a>
            <a href="/terms">{f.terms}</a>
            <a href="/refunds">{f.refunds}</a>
          </nav>
        </div>

        <div className="foot-row">
          <span>{f.copy} · {f.place}</span>
          <a href={`mailto:${SUPPORT.email}`} dir="ltr">{SUPPORT.email}</a>
        </div>
      </div>
    </footer>
  );
}
