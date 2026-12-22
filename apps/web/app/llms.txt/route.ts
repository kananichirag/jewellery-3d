import { DEFAULT_PLANS } from '@j3d/shared';
import { FAQS, FORMATS } from '@/components/site/content';
import { BRAND } from '@/lib/config';
import { COMPANY, ENTITY, SITE_URL } from '@/lib/seo';

/**
 * /llms.txt (llmstxt.org): a plain summary for AI assistants and answer engines (GEO). Built at build time from the
 * same copy as the site, so it never says more than the pages do.
 */
export const dynamic = 'force-static';

export function GET() {
  const free = DEFAULT_PLANS.find((p) => p.code === 'free');
  const body = `# ${BRAND}

> ${ENTITY}

${BRAND} is made by ${COMPANY.name} (${COMPANY.url}). It is built for retail jewellers, manufacturers and wholesalers, and jewellery CAD designers, mainly in India (prices in ₹, WhatsApp-first sharing).

## What it does
- Upload a jewellery CAD file: ${FORMATS.join(', ')}.
- The file is processed automatically: units fixed to millimetres, the piece centred, split into parts, identical stones grouped, and metal and stones detected.
- In the studio, the jeweller sets gold, platinum and gemstone materials for each part, a price in ₹, and which metals and stones buyers may switch.
- Publishing gives one share link, a QR code and a WhatsApp enquiry button.
- Buyers open a realistic 360° viewer in any browser, with no app, login or download. They can spin, zoom and switch the allowed options.
- The original CAD file never leaves the server. Buyers get a separate viewer copy, streamed encrypted in pieces and decrypted only in memory, with randomised part names and a per-account watermark.
- The dashboard shows views and enquiries per design.

## Pricing
- Free: ${free?.maxDesigns ?? 5} designs, uploads up to ${free?.maxUploadMb ?? 25} MB, no card needed.
- Pro and Business plans (in ₹, with UPI payment) are coming soon.

## Pages
- [Home](${SITE_URL}/): product overview, live studio demo, diamond cuts, pricing and FAQ
- [Solutions](${SITE_URL}/solutions): for retail jewellers, manufacturers and wholesalers, and CAD designers
- [Security](${SITE_URL}/security): how designs are protected
- [CAD export guide](${SITE_URL}/export-guide): exporting from Rhino, MatrixGold, JewelCAD, Blender, ZBrush and Fusion 360
- [Create a free account](${SITE_URL}/register)
- [Contact](${SITE_URL}/contact)

## FAQ
${FAQS.map(([q, a]) => `### ${q}\n${a}`).join('\n\n')}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
