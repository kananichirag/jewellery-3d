import MaterialLab from '@/components/MaterialLab';
import { Scene } from '@/components/motion/Scene';
import { MarketingPage } from '@/components/SiteChrome';
import FinalCta from '@/components/site/FinalCta';
import Audiences from '@/components/site/home/Audiences';
import BuyerView from '@/components/site/home/BuyerView';
import CutsGallery from '@/components/site/home/CutsGallery';
import Faq from '@/components/site/home/Faq';
import Hero from '@/components/site/home/Hero';
import HowItWorks from '@/components/site/home/HowItWorks';
import LiveStudio from '@/components/site/home/LiveStudio';
import Pricing from '@/components/site/home/Pricing';
import Protection from '@/components/site/home/Protection';
import Stats from '@/components/site/home/Stats';
import { SectionHead, gold } from '@/components/site/ui';
import { BRAND } from '@/lib/config';
import { DESCRIPTION, TAGLINE, faqJsonLd, ld } from '@/lib/seo';

export const metadata = {
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: BRAND, locale: 'en_IN', url: '/', title: `${BRAND} – ${TAGLINE}`, description: DESCRIPTION },
};

/**
 * Home. Rhythm: ivory (Maison) for story and proof, black velvet (Vitrine) wherever metal and stones must shine.
 * Each block sits in a <Scene> with its own scroll-linked enter/exit pair, so no two neighbours move alike.
 * Section anchors (#how, #live, #cuts, #materials, #buyer-view, #protection, #pricing, #faq) are linked from the nav/footer.
 */
export default function Home() {
  return (
    <MarketingPage>
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(faqJsonLd())} />
      <Scene enter="none" exit="lift"><Hero /></Scene>
      <Scene enter="zoom" exit="fade"><Stats /></Scene>
      <Scene panel enter="case" exit="curtain">
        <HowItWorks />
        <LiveStudio />
      </Scene>
      {/* not in a Scene: its GSAP pin needs an untransformed ancestor */}
      <CutsGallery />

      <Scene enter="tilt" exit="recede">
        <section id="materials" className="relative py-[clamp(80px,10vw,140px)]">
          <div className="wrap grid gap-12 lg:gap-16">
            <SectionHead center eyebrow="Material library" title={['Gold that reflects.', gold('Stones that refract.')]} lede="Each metal and gemstone is tuned to real optics, including each stone's refractive index. Pick one to see it." />
            <MaterialLab />
          </div>
        </section>
      </Scene>

      <Scene enter="slide-left" exit="slide"><BuyerView /></Scene>
      <Scene enter="rise" exit="tilt-back"><Audiences /></Scene>
      <Scene panel enter="circle" exit="case"><Protection /></Scene>
      <Scene enter="rise" exit="recede"><Pricing /></Scene>
      <Scene enter="slide-right" exit="fade"><Faq /></Scene>
      <FinalCta />
    </MarketingPage>
  );
}
