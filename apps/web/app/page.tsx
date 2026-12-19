import Link from 'next/link';
import HeroVisual from '@/components/HeroVisual';
import { I } from '@/components/Icons';
import { SiteFooter, SiteNav } from '@/components/SiteChrome';
import { BRAND } from '@/lib/config';

const features = [
  { icon: I.orbit, t: 'True 360°, true sparkle', d: 'Diamonds that refract light and gold that reflects the room. Buyers spin and zoom on any phone, with no app and no login.' },
  { icon: I.palette, t: 'Every metal, every stone', d: 'Drag a colour onto any part to make two-tone pieces. Buyers can switch between gold, platinum and coloured stones.' },
  { icon: I.whatsapp, t: 'Made for WhatsApp', d: 'One link per design and an enquiry button on every view, so buyers reach you straight away.' },
  { icon: I.shield, t: 'Your designs stay yours', d: 'Files are encrypted with their own keys, never offered as downloads, and watermarked per account.' },
  { icon: I.qr, t: 'QR cards for the counter', d: 'Print-ready QR cards for display stands and tags. A buyer scans one and sees the piece in 3D.' },
  { icon: I.layers, t: 'Upload what you have', d: 'GLB, STL, OBJ or Rhino. We split the parts and find the stones for you, then you check them.' },
];

const plans = [
  { name: 'Free', price: '₹0', note: 'To try it out', items: [['5 designs', 1], ['360° viewer, link, QR, WhatsApp', 1], ['Metal options for buyers', 1], ['Stone options', 0], [`${BRAND} watermark shown`, 0], ['Your brand on the viewer', 0]] },
  { name: 'Pro', price: 'Soon', note: 'Shops and designers', best: true, items: [['100 designs', 1], ['360° viewer, link, QR, WhatsApp', 1], ['Metal and stone options', 1], ['No watermark', 1], ['Your name and colours', 1], ['Uploads up to 100 MB', 1]] },
  { name: 'Business', price: 'Soon', note: 'Brands and manufacturers', items: [['Unlimited designs', 1], ['Everything in Pro', 1], ['Website embed', 1], ['Team accounts', 1], ['AR ring try-on', 1], ['Custom domain', 1]] },
] as const;

export default function Home() {
  return (
    <div className="site">
      <SiteNav />
      <main className="container">
        <section className="hero">
          <div className="stack" style={{ gap: 28 }}>
            <span className="eyebrow reveal">3D jewellery studio</span>
            <h1 className="reveal d1">
              Every design,<br />
              <span className="serif-italic gold-text">in brilliant</span> 360°.
            </h1>
            <p className="lede reveal d2">
              Upload your CAD file and share a realistic, spinning 3D view with sparkling diamonds and real gold. Send it on WhatsApp, as a QR code or on your website, before you cast a single piece.
            </p>
            <div className="row reveal d3" style={{ gap: 14 }}>
              <Link href="/register" className="btn gold">Start free <I.arrow width={16} /></Link>
              <Link href="/login" className="btn ghost">Log in</Link>
            </div>
            <div className="trust reveal d3">
              <span><I.shield width={16} /> Encrypted designs</span>
              <span><I.eye width={16} /> No app for buyers</span>
              <span><I.sparkle width={16} /> Made for Indian jewellers</span>
            </div>
          </div>
          <HeroVisual />
        </section>

        <hr className="divline" />

        <section className="section" id="features">
          <div className="section-head">
            <span className="eyebrow">Why jewellers choose {BRAND}</span>
            <h2>Show the piece. <span className="serif-italic gold-text">Not a photo of it.</span></h2>
            <p className="muted">Flat photos don't sell fine jewellery. A piece the buyer can turn in their own hand does.</p>
          </div>
          <div className="features">
            {features.map((f) => (
              <div key={f.t} className="feature">
                <div className="ico"><f.icon /></div>
                <h3>{f.t}</h3>
                <p>{f.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section" style={{ paddingTop: 0 }}>
          <div className="section-head">
            <span className="eyebrow">How it works</span>
            <h2>From CAD to customer in a minute.</h2>
          </div>
          <div className="steps">
            {[
              ['Upload', 'Drop in your GLB, STL, OBJ or Rhino file. We prepare it, find the stones and encrypt it.'],
              ['Style', 'Drag gold, platinum and gemstone colours onto the piece, and choose what buyers can switch.'],
              ['Share', 'Publish to get a link, a QR card and a WhatsApp message. Watch the views and enquiries arrive.'],
            ].map(([t, d], i) => (
              <div key={t} className="step">
                <div className="num gold-text">0{i + 1}</div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section protect" id="protection" style={{ paddingTop: 0 }}>
          <div>
            <span className="eyebrow">Design protection</span>
            <h2>Your production file <span className="serif-italic gold-text">never leaves</span> our server.</h2>
            <p className="muted">
              Every design is encrypted with its own key. Buyers get the view and never a download. Each account's copies carry an invisible watermark,
              so a leak can be traced. You choose how protected each design is.
            </p>
          </div>
          <div className="levels">
            {[
              ['Protected 3D', 'Encrypted, chunked and decrypted only in memory. Works only on your links.'],
              ['Preview quality', "Buyers get a slightly simplified model that can't be used for casting."],
              ['Image-based 360°', 'For your best designs: buyers receive only images, never a 3D file.'],
            ].map(([t, d], i) => (
              <div key={t} className="level">
                <b>{i + 1}</b>
                <div><strong>{t}</strong><span className="muted small">{d}</span></div>
              </div>
            ))}
          </div>
        </section>

        <section className="section" id="pricing" style={{ paddingTop: 0 }}>
          <div className="section-head">
            <span className="eyebrow">Plans</span>
            <h2>Start free. Upgrade when it sells.</h2>
            <p className="muted">Paid plans in ₹, with UPI, are coming soon.</p>
          </div>
          <div className="plans">
            {plans.map((p) => (
              <div key={p.name} className={`plan ${'best' in p ? 'best' : ''}`}>
                {'best' in p && <span className="tag">Most popular</span>}
                <div>
                  <h3 style={{ marginBottom: 4 }}>{p.name}</h3>
                  <span className="muted small">{p.note}</span>
                </div>
                <div className="price">{p.price}</div>
                <ul>
                  {p.items.map(([t, on]) => (
                    <li key={t} className={on ? '' : 'off'}>{on ? <I.check /> : <I.x />}{t}</li>
                  ))}
                </ul>
                <Link href="/register" className={`btn ${'best' in p ? 'gold' : ''}`}>Get started</Link>
              </div>
            ))}
          </div>
        </section>

        <section className="cta-band">
          <span className="eyebrow">Ready when you are</span>
          <h2 style={{ marginTop: 14 }}>Put your next design in your buyer's hands.</h2>
          <p className="muted" style={{ maxWidth: 520, margin: '0 auto 28px' }}>Your first five designs are free. Setup takes about a minute.</p>
          <Link href="/register" className="btn gold">Create your free account <I.arrow width={16} /></Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
