import { SiteFooter, SiteNav } from '@/components/SiteChrome';
import { renderDoc } from '@/lib/markdown';

export const metadata = { title: 'CAD export guide' };

export default async function Page() {
  const html = await renderDoc('jeweller-export-guide.md');
  return (
    <div className="site">
      <SiteNav />
      <main className="container prose" dangerouslySetInnerHTML={{ __html: html }} />
      <SiteFooter />
    </div>
  );
}
