# UI design prompts for Facetra

Use these prompts in an AI UI generator such as v0, Lovable, Bolt, Galileo, Uizard or Figma AI.

**How to use**

1. Paste the **Global brief** first, on its own, in every new chat or project. It sets the brand, colours, fonts and rules.
2. Then paste **one screen prompt at a time**. AI tools give much better results one screen at a time than with everything at once.
3. If the tool asks for a stack, say: *Next.js + React + plain CSS (or Tailwind), no component library*.
4. The 3D ring will not render in a design tool. Ask for a **placeholder: a large product photo of a diamond ring on pure white**, inside a box labelled "3D viewer".

---

## Global brief (paste this first)

```
You are designing "Facetra", a premium web app for jewellers in India.

WHAT IT DOES
Jewellers upload a 3D CAD file of a ring, pendant, earring or bangle. Facetra turns it into a
realistic, spinning 360° view with sparkling diamonds and real-looking gold. The jeweller shares
it with buyers as a link, a QR code or on WhatsApp. Buyers can rotate it, zoom in, switch metal
(yellow / rose / white gold, platinum, silver) and stone colour, and tap "Enquire on WhatsApp".
The original CAD file is encrypted and never given to buyers.

WHO USES IT
1. Jewellers and their staff: small to mid-size shops and manufacturers in India. Often on a
   laptop in the shop, sometimes on a phone. Not technical. Want it to look expensive.
2. Buyers: open a link from WhatsApp, almost always on a phone. No login, no app.
3. Facetra team (admins): manage accounts, plans and abuse reports.

BRAND FEEL
Dark luxury, like a high-end jewellery house website at night. Calm, a lot of empty space,
precise, never loud. Think Cartier and Tiffany product pages, but on a near-black background
with champagne gold accents. No neon, no bright gradients, no cartoon icons, no emojis.

COLOURS
- Page background: #0c0c0e (near-black); raised surfaces #141417 and #1b1b1f
- Lines and borders: rgba(255,255,255,0.08), stronger rgba(255,255,255,0.14)
- Text: #f4efe6 (warm white), secondary #c9c2b6, muted #8f897f
- Accent: champagne gold #d4b27a; light gold #f2d79b; gold gradient #f6e6bd → #d4b27a → #9a7740
- Success #7fcf9a, warning #e7b86a, error #e98a8a; WhatsApp green #25d366 (only on WhatsApp buttons)
- THE 3D STAGE IS ALWAYS PURE WHITE (#ffffff), like a product photo, even inside dark pages.

TYPE
- Headings: "Cormorant Garamond" (serif), weight 500–600, large and elegant, tight letter spacing.
  Italic gold words are allowed for emphasis in hero headings.
- Everything else: "Inter", 14–16 px, weight 400–600.
- Small labels: 10–11 px, uppercase, letter spacing 0.24em, muted or gold.

LOGO
A brilliant-cut diamond drawn in thin gold-gradient lines, with a small four-point sparkle at its
top right. Next to it the word FACETRA in uppercase serif, wide letter spacing (0.28em).

COMPONENTS
- Buttons: pill-shaped (fully rounded). Primary = gold gradient fill with dark text and a soft
  gold glow. Secondary = transparent with a thin border. Danger = red text with a thin red border.
- Cards: radius 20–24 px, surface #141417, 1 px border, very soft shadow, a faint gold glow in one
  corner on stat cards.
- Inputs: 46 px tall, radius 12 px, background #0f0f12, border turns gold on focus.
- Glass panels floating over the 3D stage: dark translucent (rgba(16,16,19,0.7)) with a background blur.
- Metal swatches: small glossy spheres in the metal colour. Stone swatches: small faceted gems.
  Selected swatch = gold ring around it.
- Status chips: "LIVE" (green dot), "DRAFT" (grey), "PROCESSING" (amber, pulsing).
- Icons: thin 1.6 px line icons (like Lucide).
- Motion: slow and smooth (300–800 ms, ease-out). Content rises in gently on load. No bouncing.

RULES
- Desktop first for the jeweller app (1440 px), mobile first for the buyer viewer (390 px).
  Every screen must also work at 390 px wide.
- Plain, short English. Indian context: prices in ₹, phone numbers like +91 98765 43210.
- Accessible: contrast AA, visible focus rings (gold), labels on every input, touch targets ≥ 44 px.
- Do not invent features that are not in the screen prompt.
```

---

## A. Public website

### A1. Landing page (`/`)

```
Design the Facetra landing page (desktop 1440 px + mobile 390 px), dark luxury style from the brief.

1. Top bar: logo left; links "Features", "Protection", "Pricing", "Log in"; gold pill button
   "Start free". Sticky, becomes glass with blur on scroll.
2. Hero, two columns:
   - Left: small gold label "3D JEWELLERY STUDIO"; huge serif heading "Every design," and on the
     next line, in gold italic, "in brilliant 360°."; one paragraph: "Upload your CAD file and share
     a realistic, spinning 3D view with sparkling diamonds and real gold. Send it on WhatsApp, as a
     QR code or on your website, before you cast a single piece."; buttons "Start free →" (gold)
     and "Log in" (outline); three small trust points with icons: "Encrypted designs",
     "No app for buyers", "Made for Indian jewellers".
   - Right: a large rounded card (the live preview). Inside: a white 3D stage with a halo diamond
     ring (rose gold band, white gold head). Top-left label "LIVE PREVIEW" and the name "Halo ring
     with micro pavé". At the bottom a floating glass dock with 4 metal spheres, a thin divider,
     and 4 gem swatches (diamond, ruby, emerald, sapphire). A soft gold glow behind the card.
3. "How it works": 3 numbered steps in a row: 1 Upload your CAD (STL, OBJ, GLB, 3DM),
   2 Choose metals, stones and two-tone parts, 3 Share a link, QR code or WhatsApp message.
4. Features grid (6 cards with line icons): Real diamond sparkle; Real gold, rose gold and
   platinum; Two-tone by drag and drop; WhatsApp enquiries; QR print cards for the shop counter;
   Views and enquiry analytics.
5. "Protection" section: a short heading "Your designs stay yours", three levels shown as cards
   with a lock icon: Encrypted storage; Buyers never receive your file; Links you can switch off
   at any time.
6. Pricing: 3 plan cards. Free (₹0, 5 designs, metal colours, Facetra watermark), Pro (most
   popular, gold border, 100 designs, all stones, your logo and brand colour, no watermark),
   Business (unlimited designs, team members, priority support). Prices say "₹ — /month"
   placeholders.
7. Final call to action band: "Show buyers the piece before it exists." + gold button.
8. Footer: logo, links (Privacy, Terms, Export guide, Delete account), "Made in India".
```

### A2. Log in (`/login`)

```
Design a split-screen login page.
Left half (hidden on mobile): dark panel with a large glowing gold diamond logo mark in the
centre, and at the bottom a serif quote "The buyer turned the ring in her hand before it was
ever cast." with a small gold caption "FACETRA · 360° JEWELLERY STUDIO".
Right half: logo, heading "Welcome back", subtext "Log in to your studio.", inputs Email and
Password, full-width gold button "Log in", a "Continue with Google" button (dark style), links
"Email me a login code instead" and "Forgot password?", and "New here? Create a free account".
States: wrong password error under the form; button loading spinner; account locked message.
```

### A3. Create account (`/register`)

```
Same split layout as login. Heading "Open your studio". Inputs: Your name, Business name,
Email, Password (with strength hint "At least 10 characters"). Checkbox "I agree to the Terms
and Privacy Policy". Gold button "Create free account". "Continue with Google". Small line:
"Free plan: 5 designs, no card needed."
```

### A4. Forgot password / login code (`/forgot`)

```
Two steps on one card. Step 1: Email input, button "Send code". Step 2: 6 separate digit boxes for
the code (auto-advance), new password input, button "Set new password", link "Resend code (in 30s)".
Success state with a check mark and "Back to log in".
```

### A5. Content pages (Privacy, Terms, Export guide, Delete account)

```
A readable article layout on the dark site: max width 720 px, serif H1, Inter body at 17 px with
1.7 line height, gold section numbers, a sticky table of contents on the left on desktop.
The Export guide has one card per CAD program (Rhino, MatrixGold, JewelCAD, Blender) with
numbered steps and a "Best format: GLB" tip.
```

---

## B. Jeweller app (logged in)

Every app screen shares a **top navigation bar**: logo; tabs "Collection", "Upload", "Settings"
(active tab has a gold underline); on the right a plan chip ("FREE" or "PRO" in gold outline), the
business name, a round gold avatar with the initial, and a "Log out" pill button.

### B1. Collection (dashboard home, `/dashboard`)

```
Design the jeweller's home screen: their collection of 3D designs.
- Header: small gold label "WELCOME, RAHUL" and serif H1 "Your collection"; gold button
  "Upload design" on the right.
- 3 stat cards in a row: "DESIGNS 3 / 5" with a thin gold progress bar (plan limit);
  "VIEWS · 30 DAYS 1,284"; "WHATSAPP ENQUIRIES · 30 DAYS 37". Big serif numbers.
- Toolbar: segmented tabs "All / Live / Drafts" and a round search field "Search designs".
- Grid of design cards (4 per row at 1440 px, 2 on tablet, 1 on mobile). Each card: square
  thumbnail of the jewellery on a pure white background, status chip top-left (LIVE / DRAFT /
  PROCESSING with shimmer / FAILED in red), design name in serif, date, and an eye icon with the
  view count. Hover: card lifts slightly, a gold border appears, quick actions show (Copy link,
  WhatsApp, Open).
- The last card is a dashed "+ Add a design" card.
- Empty state (no designs): centred diamond logo, "Your first piece is one upload away",
  gold button "Upload a CAD file", link "How to export from your CAD software".
- Plan limit reached: a gold banner "You've used 5 of 5 free designs. Upgrade to Pro".
```

### B2. Upload (`/dashboard/upload`)

```
Design the upload screen, centred column of 720 px.
- Gold label "NEW DESIGN", serif H1 "Bring a piece to life".
- Stepper: (1) Choose file → (2) Upload → (3) Prepare & encrypt. Active step in gold.
- Large dashed drop zone with a gold diamond icon: "Drop your CAD file here", "or click to browse
  · up to 25 MB", and format chips "GLB · best", "STL", "OBJ", "GLTF", "RHINO .3DM".
  Drag-over state: gold border and a soft glow.
- After choosing: a file row with the file icon, name, size and an "x" to remove.
- Input "Design name" (placeholder "e.g. Solitaire ring R-1042").
- Gold button "Upload design" and a link "How to export from Rhino, MatrixGold or JewelCAD".
- Uploading: a thin gold progress bar with percent and "Uploading 12.4 of 18 MB".
- Preparing: animated diamond logo and the text "Converting, finding the stones, compressing and
  encrypting. Usually under a minute." Then it opens the Design Studio automatically.
- Errors: "This file type isn't supported", "This file is bigger than your plan allows (25 MB)",
  "We couldn't read this file. Try exporting as GLB."
- Footer note with a shield icon: "Your file is encrypted on our server. Buyers never get your
  original file."
```

### B3. Design Studio (`/dashboard/designs/:id`), the most important screen

```
Design the Design Studio, where a jeweller styles one piece before sharing it.
Layout (desktop): full height under the top bar. Left = big 3D stage (about 70% width).
Right = a 410 px side panel.

THE 3D STAGE (pure white background, like a product photo)
- A halo diamond ring in the middle, slowly spinning, with a soft shadow under it.
- Top-left, floating: a round back button, the design name as a large serif inline-editable title
  (looks like text, a subtle box appears on hover/focus), and a status chip (LIVE / DRAFT).
- Left edge, floating dark glass pill: the PALETTE. Label "METAL" with 5 glossy metal spheres
  (Yellow gold, Rose gold, White gold, Platinum, Silver), a thin divider, label "STONE" with 6 gem
  swatches (Diamond, Ruby, Emerald, Sapphire, Yellow diamond, Pink diamond). Hovering a swatch
  shows a tooltip "Rose gold · drag or click to paint".
- Top-centre hint pill: "Drag a colour onto any part to make it two-tone".
- Bottom-centre floating glass toolbar: Reset view, Auto-spin toggle.
- Toast above the toolbar after a change: "White gold → Prongs   Undo".

DRAG AND DROP (show these states as separate frames)
1. Dragging: the swatch follows the cursor as a floating sphere with a small label under it;
   the stage gets a thin gold inner border; the hint pill says "Drop on Prongs".
2. Hovered part is outlined with a thin gold wireframe glow on the 3D model.
3. Dropping on empty white space sets the main colour: toast "Rose gold is now the main metal".
4. Brush mode (click a swatch instead of dragging): cursor becomes a crosshair, hint pill in gold
   "Painting with White gold. Tap any part. Esc to stop."

SIDE PANEL
- Top row: gold button "Publish" (or outline "Unpublish" when live), "Unsaved" text, "Save" button.
- Tabs with a gold underline: "Design", "For buyers", "Share" (a green dot when live).

Tab "Design":
- Section "PARTS" with a help line. A list of part rows: Shank, Halo Setting, Prongs,
  Bead Setting, Diamond Center, Diamond Halo, Diamond Pave. Each row: a swatch if the part has a
  locked colour (else a dashed circle with "AUTO"), the part name, a sub-line ("Rose gold · locked"
  or "Follows main metal"), an "x" to unlock, and a small segmented control "Metal | Stone".
  Selected row has a gold border; hovering a row highlights that part on the 3D model.
  Rows are also drop targets for dragged swatches.
- Section "MAIN COLOURS": the metal spheres and stone gems; the current main ones have gold rings.

Tab "For buyers":
- "Metals buyers can switch to": metal swatches as toggle tiles with names (multi-select, gold check).
- "Stones buyers can switch to": same for stones. On the Free plan this is locked with a small
  "PRO" badge and "Upgrade to let buyers try stone colours".
- "Viewer": toggles "Auto-spin (The piece turns slowly until the buyer touches it)" and
  "WhatsApp enquiry button (Buyers message you with this design's link)". If no WhatsApp number:
  "Add your WhatsApp number in Settings".

Tab "Share":
- If not live: an empty card "Not live yet" + gold "Publish" button.
- If live: a gold-bordered card "LIVE LINK" with the URL in a read-only field and a gold "Copy"
  button, then two buttons "WhatsApp" (green outline) and "Open"; "1,284 views" with an eye icon.
- "QR CODE": a white QR tile, buttons "PNG" and "Print card" (A6 card for the shop counter).
- Panel footer: red outline "Delete design".

OTHER STATES
- Processing: centred card with a pulsing diamond logo and shimmer bar.
- Failed: error text, "Try again" gold button, "Delete", link to the export guide.

MOBILE / TABLET: the stage on top (70% of screen height), the palette as a horizontal strip at
the bottom of the stage, the panel below as a normal page.
```

### B4. Settings (`/dashboard/settings`)

```
Design the Settings page: a left vertical menu (Business, Profile, Plan, Delete account) and the
content on the right in cards.
- Business: Business name; WhatsApp number with +91 prefix (placeholder "98765 43210") and help
  "Buyers' enquiries go here"; Logo upload (square, shown in the viewer on Pro); Brand colour
  picker (Pro); button "Save changes".
- Profile: Your name, Email (read-only with a "Verified" chip), Change password, Sign out of all
  devices.
- Plan: current plan card (name, "3 of 5 designs used" bar), the 3 plans side by side with
  "Upgrade" buttons, billing history table (date, plan, amount in ₹, invoice link).
- Delete account: red-bordered danger card explaining that all designs and links are deleted
  permanently; input "Type DELETE to confirm", Password, red button "Delete my account".
```

---

## C. Buyer's 360° viewer (opened from WhatsApp, no login)

```
Design the buyer's 360° viewer, mobile first (390 × 844), plus desktop (1280 × 820).
It is a full-screen page with a PURE WHITE background (product-photo look) and a very soft
grey vignette at the edges.
- Centre: the 3D jewellery piece, large, slowly spinning, soft shadow beneath.
- Top-left: design name in serif (dark text, e.g. "Halo micro pavé ring"); under it a small
  jeweller logo or name in their brand colour (Pro), or a tiny "Made with Facetra" mark (Free).
- Top-right: two round white buttons with thin grey borders: Reset view, Fullscreen.
- Bottom-centre:
  - The current choice as serif text: "Rose gold · Diamond".
  - A white pill dock with glossy metal spheres (only the metals the jeweller allowed), a thin
    divider, then gem swatches (if allowed). Selected = gold ring.
  - A big green pill button with the WhatsApp icon: "Enquire on WhatsApp".
- First visit hint (fades after 3 s): a hand icon "Drag to turn · pinch to zoom".
- Loading state: white screen, the gold diamond logo pulsing, a thin gold progress bar,
  "Preparing your 360° view".
- Link off / expired state: white screen, diamond logo, "This design is no longer available",
  "Please contact the jeweller", WhatsApp button if known.
- No browser chrome, no menus, no download or share buttons (the designs are protected).
```

### C2. QR print card (A6, for the shop counter)

```
Design a printable A6 portrait card (105 × 148 mm), white background, elegant.
Top: jeweller's logo or name. Middle: a large QR code with a thin gold frame. Under it, serif:
"Scan to see it in 360°", and the design name. Bottom: small "Turn it, zoom in, try other metals"
and a tiny "Facetra" mark.
```

---

## D. Facetra admin console (for our team, not built yet)

```
Design an internal admin console for the Facetra team, same dark luxury style but denser (data
heavy). Left sidebar: Overview, Businesses, Users, Designs, Plans, Reports, System, Audit log.

- Overview: KPI cards (Businesses, Active this week, Designs live, Viewer sessions today,
  WhatsApp enquiries today, Storage used), a line chart of daily viewer sessions (30 days),
  a bar chart of new sign-ups per day, a list of the latest processing failures.
- Businesses: searchable table (Name, Owner email, Plan, Designs used / limit, Views 30d,
  Created, Status) with filters by plan and status; row opens a detail drawer with members,
  designs, plan change, "Suspend" and "Delete" (with confirmation).
- Users: table with email, name, business, last login, 2FA on/off, locked; actions: reset
  password link, unlock, sign out everywhere.
- Designs: table with thumbnail (white background), title, business, status, triangles, size,
  views, created; filter by status (processing, failed, live); action "Take down" for abuse.
- Plans: editable plan cards (name, price ₹, design limit, upload MB, features toggles).
- Reports: abuse / copyright reports queue with status (new, reviewing, resolved).
- System: health tiles (API, worker queue length, Redis, MongoDB, storage disk, ClamAV) with
  green/amber/red states; recent job failures with error messages.
- Audit log: time, actor, action, target, IP; filter and export CSV.
Every destructive action needs a confirmation dialog that names the target.
```

---

## Tips for a better result

- If the result looks generic, add: *"More whitespace. Fewer borders. Larger serif headings. Only
  one gold accent per area."*
- If it is too dark to read, add: *"Increase body text to #c9c2b6 and keep contrast AA."*
- Ask for **every state** listed (empty, loading, error, success). AI tools often skip them.
- Keep the 3D stage white everywhere: studio, viewer, thumbnails.
- When you have a design you like, send the screenshots back here and we will build it into the app.
