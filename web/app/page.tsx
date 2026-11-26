import type { Metadata } from "next";
import { Nav } from "@/components/site/Nav";
import { TryLab } from "@/components/site/TryLab";
import { Pricing } from "@/components/site/Pricing";
import { Faq } from "@/components/site/Faq";
import { Footer } from "@/components/site/Footer";
import { SiteHead } from "@/components/site/SiteHead";
import { LangShell } from "@/components/site/LangShell";
import { HomeHero } from "@/components/site/home/HomeHero";
import { Problem } from "@/components/site/home/Problem";
import { HowStory } from "@/components/site/home/HowStory";
import { Benefits } from "@/components/site/home/Benefits";
import { Contact } from "@/components/site/home/Contact";
import { HomeMotion } from "@/components/site/home/HomeMotion";
import { COPY } from "@/lib/site-copy";
import "@/components/site/site.css";
import "@/components/site/home/home.css";

export const metadata: Metadata = {
  title: COPY.tr.meta.title,
  description: COPY.tr.meta.desc,
};

// Hero → Problem → How it works → Benefits → Live demo → Pricing → FAQ → Contact
export default function Home() {
  return (
    <LangShell>
      <Nav />
      <HomeMotion>
        <HomeHero />
        <Problem />
        <HowStory />
        <Benefits />
        <section className="mk-sec" id="try">
          <div className="mk-wrap">
            <SiteHead k="lab" />
            <TryLab />
          </div>
        </section>
        <Pricing />
        <Faq />
        <Contact />
      </HomeMotion>
      <Footer />
    </LangShell>
  );
}
