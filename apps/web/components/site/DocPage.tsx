import Link from 'next/link';
import { I } from '@/components/Icons';
import { MarketingPage } from '@/components/SiteChrome';
import { renderDoc } from '@/lib/markdown';

/** Long-form pages rendered from /docs: an ivory reading column with a small header band. */
export default async function DocPage({ file, eyebrow, gem = 'emerald' }: { file: string; eyebrow: string; gem?: string }) {
  const html = await renderDoc(file);
  return (
    <MarketingPage>
      <div className="relative overflow-hidden border-b border-line bg-surface-2/50">
        <img src={`/gems/${gem}.webp`} alt="" aria-hidden width={512} height={512} className="pointer-events-none absolute -top-10 -right-16 w-56 rotate-12 opacity-30 blur-[1px] sm:w-72 sm:opacity-40" />
        <div className="wrap relative flex items-center gap-3 py-5 text-[13px] text-muted">
          <Link href="/" className="inline-flex items-center gap-1.5 hover:text-ink"><I.back width={15} /> Home</Link>
          <span className="text-faint">/</span>
          <span className="eyebrow-line">{eyebrow}</span>
        </div>
      </div>
      <div className="wrap">
        <article className="prose mx-auto py-12 sm:py-16 [&>h1:first-child]:mt-0" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </MarketingPage>
  );
}
