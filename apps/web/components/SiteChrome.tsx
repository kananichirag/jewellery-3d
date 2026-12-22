import Link from 'next/link';
import { Logo } from '@j3d/ui';
import { I } from '@/components/Icons';
import { PageTransition } from '@/components/motion/PageTransition';
import { SmoothScroll } from '@/components/motion/SmoothScroll';
import { BackToTop, FooterWordmark } from '@/components/site/FooterBits';
import { BRAND, COMPANY, SUPPORT_EMAIL, SUPPORT_WHATSAPP } from '@/lib/config';

// The header is interactive (mobile menu, scroll state), so it lives in a client component
export { SiteNav } from '@/components/SiteNav';
import { SiteNav } from '@/components/SiteNav';

const COLUMNS = [
  { title: 'Product', links: [['How it works', '/#how'], ['Diamond cuts', '/#cuts'], ['Buyer view', '/#buyer-view'], ['Pricing', '/#pricing']] },
  { title: 'Solutions', links: [['Retail jewellers', '/solutions#jewellers'], ['Manufacturers', '/solutions#manufacturers'], ['CAD designers', '/solutions#designers'], ['Security', '/security']] },
  { title: 'Help', links: [['CAD export guide', '/export-guide'], ['FAQ', '/#faq'], ['Contact', '/contact'], ['Log in', '/login']] },
  { title: 'Legal', links: [['Privacy', '/privacy'], ['Terms', '/terms'], ['Delete account', '/delete-account']] },
] as const;

/** Every public page: ivory "Maison" scheme, Lenis smooth scrolling, sticky header, footer. */
export function MarketingPage({ children, className = '', darkHero = false }: { children: React.ReactNode; className?: string; darkHero?: boolean }) {
  return (
    // overflow-x-clip: sections that slide in sideways (<Scene>) must never widen the page; clip keeps sticky working
    <div className={`theme-light site-light min-h-dvh overflow-x-clip bg-bg text-ink ${className}`}>
      <SmoothScroll />
      <PageTransition />
      <SiteNav overDark={darkHero} />
      <main id="main">{children}</main>
      <SiteFooter />
    </div>
  );
}

const TRUST = [
  { icon: I.lock, label: 'AES-256 per design' },
  { icon: I.eye, label: 'Rendered on the buyer\'s device' },
  { icon: I.whatsapp, label: 'WhatsApp-ready links' },
];

/**
 * Dark "vitrine" footer: the page ends on black velvet, like a display case. A closing line with the two main
 * actions, the brand block and link columns, the wordmark rising out of the floor, and a base line.
 */
export function SiteFooter() {
  return (
    <footer className="theme-dark relative isolate overflow-hidden bg-[#0a0a0c] text-ink">
      <div aria-hidden className="pointer-events-none absolute -top-48 left-1/2 -z-10 h-96 w-[64rem] max-w-[150vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(212,178,122,0.16),transparent)]" />
      <div aria-hidden className="fire-hairline absolute inset-x-0 top-0 opacity-60" />

      <div className="wrap relative">
        {/* closing line */}
        <div className="flex flex-col gap-8 border-b border-line py-16 md:flex-row md:items-end md:justify-between lg:py-20">
          <div className="grid gap-4">
            <p className="m-0 max-w-xl font-serif text-[clamp(30px,4.2vw,52px)] leading-[1.05] font-display">
              Every design, <em className="text-gold-grad">in brilliant 360°.</em>
            </p>
            <p className="m-0 flex flex-wrap gap-x-5 gap-y-1.5 text-[13.5px] text-muted">
              <span className="inline-flex items-center gap-1.5"><I.check width={14} height={14} className="text-gold" /> First five designs free</span>
              <span className="inline-flex items-center gap-1.5"><I.check width={14} height={14} className="text-gold" /> No card needed</span>
              <span className="inline-flex items-center gap-1.5"><I.check width={14} height={14} className="text-gold" /> Live in about a minute</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/register" className="btn gold lg group">
              Start free <I.arrow width={16} className="transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
            <Link href="/contact" className="btn ghost lg">
              Talk to us
            </Link>
          </div>
        </div>

        {/* brand + links */}
        <div className="grid gap-12 py-14 lg:grid-cols-[1.35fr_repeat(4,1fr)] lg:gap-8 lg:py-16">
          <div className="grid content-start gap-5">
            <Logo name={BRAND} size={30} tagline="3D jewellery studio" />
            <p className="m-0 max-w-sm text-[14px] leading-relaxed text-muted">
              Realistic, protected 360° views of every design, for jewellers, manufacturers and CAD designers. Ready for WhatsApp, QR cards and your website.
            </p>
            <div className="flex flex-wrap gap-2">
              {!SUPPORT_EMAIL && !SUPPORT_WHATSAPP && (
                <Link href="/contact" className="inline-flex items-center gap-2 rounded-full border border-line-strong px-4 py-2 text-[13px] text-ink-2 transition-colors hover:border-gold hover:text-ink">
                  <I.mail width={15} height={15} /> Contact us
                </Link>
              )}
              {SUPPORT_EMAIL && (
                <a href={`mailto:${SUPPORT_EMAIL}`} className="inline-flex items-center gap-2 rounded-full border border-line-strong px-4 py-2 text-[13px] text-ink-2 transition-colors hover:border-gold hover:text-ink">
                  <I.mail width={15} height={15} /> {SUPPORT_EMAIL}
                </a>
              )}
              {SUPPORT_WHATSAPP && (
                <a href={`https://wa.me/${SUPPORT_WHATSAPP}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-line-strong px-4 py-2 text-[13px] text-ink-2 transition-colors hover:border-wa hover:text-ink">
                  <I.whatsapp width={15} height={15} /> WhatsApp us
                </a>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 lg:col-span-4 lg:gap-8">
            {COLUMNS.map((c) => (
              <nav key={c.title} aria-label={c.title} className="grid content-start gap-3.5">
                <h4 className="m-0 mb-1 font-sans text-[11px] font-semibold tracking-[0.26em] text-gold uppercase">{c.title}</h4>
                {c.links.map(([label, href]) => (
                  <Link key={href} href={href} className="group inline-flex w-fit items-center gap-1.5 text-[14px] text-ink-2 transition-colors hover:text-ink">
                    <span className="relative">
                      {label}
                      <span className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-gold transition-transform duration-500 ease-lux group-hover:scale-x-100" />
                    </span>
                    <I.arrow width={12} height={12} className="-translate-x-1 text-gold opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
                  </Link>
                ))}
              </nav>
            ))}
          </div>
        </div>

        {/* wordmark */}
        <div className="relative">
          <FooterWordmark text={BRAND} />
        </div>

        {/* base line */}
        <div className="grid gap-5 border-t border-line py-7 text-[12.5px] text-muted lg:grid-cols-[1fr_auto_1fr] lg:items-center">
          <span>
            © {new Date().getFullYear()} {BRAND} by{' '}
            <a href={COMPANY.url} target="_blank" rel="noopener" className="text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-gold">{COMPANY.name}</a>. Made for jewellers in India.
          </span>
          <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0">
            {TRUST.map(({ icon: Icon, label }) => (
              <li key={label} className="inline-flex items-center gap-1.5">
                <Icon width={14} height={14} className="text-gold" /> {label}
              </li>
            ))}
          </ul>
          <div className="lg:justify-self-end">
            <BackToTop />
          </div>
        </div>
      </div>
    </footer>
  );
}
