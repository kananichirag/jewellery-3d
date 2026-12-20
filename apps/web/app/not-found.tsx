import Link from 'next/link';
import { I } from '@/components/Icons';
import { MarketingPage } from '@/components/SiteChrome';
import { Reveal } from '@/components/motion/Reveal';

export const metadata = { title: 'Page not found' };

/** Branded 404 for any unknown route. */
export default function NotFound() {
  return (
    <MarketingPage>
      <section className="wrap grid min-h-[70svh] place-items-center py-20 text-center">
        <Reveal className="grid justify-items-center gap-6">
          <img src="/gems/heart.webp" alt="" aria-hidden width={180} height={180} className="w-36 animate-float drop-shadow-[0_30px_40px_rgba(60,40,10,0.3)] motion-reduce:animate-none sm:w-44" />
          <span className="eyebrow-line">Error 404</span>
          <h1 className="m-0 max-w-xl font-serif text-[clamp(36px,5vw,60px)] leading-[1.05] font-display">
            This piece isn’t in <span className="italic text-gold-grad">our collection.</span>
          </h1>
          <p className="m-0 max-w-md text-[15.5px] text-muted">The page may have moved, or the link may be mistyped. If someone shared a design with you, ask them for a fresh link.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/" className="btn gold lg">Back to home <I.arrow width={16} /></Link>
            <Link href="/contact" className="btn ghost lg">Contact us</Link>
          </div>
        </Reveal>
      </section>
    </MarketingPage>
  );
}
