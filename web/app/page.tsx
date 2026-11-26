import type { Metadata } from "next";
import { Nav } from "@/components/site/Nav";
import { FilmScene } from "@/components/site/FilmScene";
import { Trusted } from "@/components/site/Trusted";
import { Features } from "@/components/site/Features";
import { TryLab } from "@/components/site/TryLab";
import { Setup } from "@/components/site/Setup";
import { Pricing } from "@/components/site/Pricing";
import { Faq } from "@/components/site/Faq";
import { FinalCta, Footer } from "@/components/site/Footer";
import { FloatingTicket } from "@/components/site/FloatingTicket";
import { Statement } from "@/components/site/Statement";
import { SiteHead } from "@/components/site/SiteHead";
import { LangShell } from "@/components/site/LangShell";
import { COPY } from "@/lib/site-copy";
import "@/components/site/site.css";

export const metadata: Metadata = {
  title: COPY.tr.meta.title,
  description: COPY.tr.meta.desc,
};

export default function Home() {
  return (
    <LangShell>
      <Nav />
      <FloatingTicket />
      <main>
        <FilmScene />
        <Trusted />
        <Statement />
        <Features />
        <section className="mk-sec mk-sec-grey" id="try">
          <div className="mk-wrap">
            <SiteHead k="lab" />
            <TryLab />
          </div>
        </section>
        <Setup />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </LangShell>
  );
}
