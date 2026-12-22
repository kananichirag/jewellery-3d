import { BRAND } from '@/lib/config';

/** Marketing copy shared by the home, solutions and security pages. Keep it true to what the product does today. */

export const FORMATS = ['GLB', 'GLTF', 'STL', 'OBJ', 'Rhino 3DM', 'MatrixGold → 3DM', 'JewelCAD → STL', 'Blender → GLB', 'ZBrush → OBJ', 'Fusion 360 → STL'];

export const STEPS = [
  { n: '01', t: 'Upload your CAD', d: 'Drop in a GLB, STL, OBJ or Rhino file. We fix units, centre the piece, split the parts and find the stones for you.' },
  { n: '02', t: 'Style it in the studio', d: 'Drag gold, platinum and gemstone colours onto any part, set a price in ₹, and choose which metals and stones buyers can switch.' },
  { n: '03', t: 'Share it everywhere', d: 'Publish to get one link, a print-ready QR card and a WhatsApp message. Watch views and enquiries arrive in your dashboard.' },
] as const;

export const BUYER_POINTS = [
  { t: 'Turn it in their hand', d: 'Drag to spin, pinch to zoom, with real refraction in every stone.' },
  { t: 'Try every option', d: 'Metal, centre stone and side stones switch instantly, only from the options you allow.' },
  { t: 'See your price', d: 'Show a price in ₹ under the piece, or leave it out for made-to-order work.' },
  { t: 'Ask you directly', d: 'The WhatsApp button opens a chat with you and the design link. Your number is never shown on the page.' },
] as const;

export const PLANS = [
  { name: 'Free', price: '₹0', note: 'To try it out', items: [['5 designs', 1], ['360° viewer, link, QR, WhatsApp', 1], ['Metal options for buyers', 1], ['Stone options', 0], [`${BRAND} watermark shown`, 0], ['Your brand on the viewer', 0]] },
  { name: 'Pro', price: 'Soon', note: 'Shops and designers', best: true, items: [['100 designs', 1], ['360° viewer, link, QR, WhatsApp', 1], ['Metal and stone options', 1], ['No watermark', 1], ['Your name and colours', 1], ['Uploads up to 100 MB', 1]] },
  { name: 'Business', price: 'Soon', note: 'Brands and manufacturers', items: [['Unlimited designs', 1], ['Everything in Pro', 1], ['Website embed', 1], ['Team accounts', 1], ['AR ring try-on', 1], ['Custom domain', 1]] },
] as const;

export const FAQS = [
  [`What is ${BRAND}?`, `${BRAND} is a 3D jewellery platform by LKR Code Orbit in Surat, India. You upload a jewellery CAD file and get a realistic, protected 360° view that buyers open from a link, a QR code or WhatsApp, and you can change metals, stones and price in the studio.`],
  ['Do my buyers need to install an app?', 'No. Your link opens in any phone or computer browser. The 3D view runs on the buyer’s own device, with no login and no download.'],
  ['Which CAD files can I upload?', 'GLB or GLTF work best because they keep part names. STL and OBJ work too: we split single meshes into parts and group identical stones. Rhino and MatrixGold .3dm files work when saved with render meshes; for JewelCAD, export STL. Uploads can be up to 25 MB on Free and 100 MB on paid plans.'],
  ['Can someone download my production file?', 'Your original file never leaves our server. Buyers receive a separate viewer copy, streamed in encrypted pieces and decrypted only in memory, with randomised part names and an invisible watermark per account.'],
  ['Does it work for every diamond cut?', 'Yes. The viewer renders the stones exactly as they are modelled in your CAD, round, oval, emerald, pear or any custom shape, with diamond-grade refraction and fire.'],
  ['How do buyers contact me?', 'Add your WhatsApp number in Settings. Each design then shows an enquiry button that opens a chat with you, with the design link already filled in.'],
  ['Can I show a price?', 'Yes. Set a price in ₹ for each design, or leave it empty to hide it.'],
  ['What does it cost?', 'Your first five designs are free, with no card needed. Paid plans in ₹, with UPI payment, are coming soon.'],
] as const;

/** Level 1 is live; levels 2 and 3 are specified (MASTER_PLAN §9.2) but not generated yet, so they say so. */
export const PROTECTION_LEVELS = [
  { t: 'Protected 3D', d: 'Encrypted, chunked and decrypted only in memory. Works only on your links.', status: 'Every plan' },
  { t: 'Preview quality', d: "Buyers get a slightly simplified model that can't be used for casting.", status: 'Pro · coming soon' },
  { t: 'Image-based 360°', d: 'For your best designs: buyers receive only images, never a 3D file.', status: 'Business · coming soon' },
] as const;

/** Who it's for: shown as tabs on the home page and as full blocks on /solutions. `soon` marks plan features not live yet. */
export const AUDIENCES = [
  {
    id: 'jewellers',
    tab: 'Retail jewellers',
    title: 'Sell pieces you haven’t cast yet.',
    lede: 'Show your whole design range without stocking it. A buyer turns the ring in their hand on WhatsApp, picks the metal and stone, and messages you to order.',
    image: '/scenes/hero-ivory-960.webp',
    points: [
      { t: 'WhatsApp and QR at the counter', d: 'One link per design and a print-ready QR card for stands and tags.' },
      { t: 'Buyers choose the options', d: 'Metal, centre stone and side stones switch instantly, limited to what you offer.' },
      { t: 'Price in ₹, or on request', d: 'Show a price under each piece, or hide it for made-to-order work.' },
      { t: 'Know what sells', d: 'Views and WhatsApp enquiries for each design, in your dashboard.' },
    ],
  },
  {
    id: 'manufacturers',
    tab: 'Manufacturers & wholesalers',
    title: 'Send the catalogue, never the CAD.',
    lede: 'Retailers and buyers see every design in full 3D, while your production files stay locked on our server. If a copy ever leaks, the watermark tells you whose account it came from.',
    image: '/scenes/workbench-800.webp',
    points: [
      { t: 'Production files never leave', d: 'Viewers stream an encrypted viewer copy with randomised part names, decrypted only in memory.' },
      { t: 'Traceable per account', d: 'Every viewer copy carries an invisible watermark tied to your account.' },
      { t: 'A link per design, at catalogue scale', d: 'Share collections with retailers on WhatsApp without sending a single file.' },
      { t: 'Teams, embed and custom domain', d: 'Business plan features for larger houses.', soon: true },
    ],
  },
  {
    id: 'designers',
    tab: 'CAD designers & studios',
    title: 'Get sign-off before the wax is printed.',
    lede: 'Send clients a realistic preview straight from your CAD export. They approve the metal and stones in 3D, and they can’t walk away with your file.',
    image: null,
    points: [
      { t: 'Straight from your CAD', d: 'Rhino and MatrixGold 3DM, JewelCAD STL, or GLB, OBJ and STL from any other tool.' },
      { t: 'Approve colours in 3D', d: 'Try two-tone metal and coloured stones live, instead of sending ten renders.' },
      { t: 'Your design stays yours', d: 'Clients can view, never download, so the file can’t go to another caster.' },
      { t: 'See when they look', d: 'Your dashboard counts every view and enquiry, day by day.' },
    ],
  },
] as const;
