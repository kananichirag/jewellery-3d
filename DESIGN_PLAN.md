# GemOrbi brand and UI plan (v2)

> The brand was renamed from Facetra to GemOrbi (Dec 2026). The logo is now a gem in orbit; see `packages/ui/src/Logo.tsx`.

## 1. What competitors do

| Site | What works | What we take |
|---|---|---|
| **iJewel3D** (closest competitor: CAD → live 360° viewer, share links) | Hero says the job in one line ("Turn your CAD into a live 360° render"). Next comes a hands-on demo ring with metal and stone swatches, then a platform grid, a long "What you get" list, testimonials, an FAQ, an enterprise CTA and a 7-column footer. | One-line promise, a hands-on demo early on, a solutions split, and an FAQ near the end. |
| **GlamAR** (3D, AR, 360° viewer) | Strong on trust: compliance badges and logo strips, repeated CTAs. Light on visuals and text-heavy. | Trust signals (our real ones: encryption, watermarking, expiring tokens), not logos we don't have. |
| **Threekit** (Jewelry Suite) | Navigation by industry and capability, plus a case study. | A **Solutions** page split by audience. |
| **RenderMyJewelry** | Self-serve: upload, set materials, share. | Clear 3-step process. |
| **Luxury jewellery houses** (Cartier, Tiffany, Ring Concierge) | Ivory and white space, serif display type, large product photography, slow and confident motion. | The light "maison" look for marketing pages. |

**Gaps in the market we can own:**
- WhatsApp-first sharing and ₹ pricing for Indian jewellers.
- Anti-piracy protection told as a story: it is a real fear for manufacturers who share CAD with retailers.
- Buyer view with no app and no login.

## 2. Direction: "Maison & Vitrine" (hybrid)

- **Maison (light):** ivory `#f8f5ef`, white cards, deep ink `#16120c`, antique gold `#9a7434` for text on light backgrounds, and the champagne gold gradient for primary buttons. Used on marketing, auth and legal pages.
- **Vitrine (dark):** the existing onyx palette. Used wherever diamonds must sparkle: 3D stages, the protection story, the footer, and the whole app (dashboard, studio, admin), which is a dark workspace like a jeweller's display case.
- **Type:** Cormorant Garamond for display, Inter for UI (unchanged).
- **Motion language:**
  - Slow ease-out entrances, staggered word reveals on headings (Motion).
  - Scroll-driven story moments, pinned sections, parallax diamonds and a horizontal cut gallery (GSAP + ScrollTrigger).
  - Everything respects `prefers-reduced-motion`.

## 3. Stack changes

- **Tailwind CSS v4** (`@tailwindcss/postcss`). Tokens are mapped from `theme.css` with `@theme inline`, so `bg-surface`, `text-ink`, `text-gold`, `border-line`… follow whichever scheme (light or dark) is active.
- Legacy CSS (`base`, `components`, `app`) is imported into the `base`/`components` cascade layers, so Tailwind utilities always win. Existing class names keep working.
- **motion** (`motion/react`) for component animation.
- **gsap** + `@gsap/react` (ScrollTrigger) for scroll storytelling.
- `.theme-light` / `.theme-dark` scopes re-declare the CSS variables, so every existing component flips correctly.

## 4. Assets (generated with Magnific, then optimised to WebP)

- `public/gems/*.webp`: 10 diamond cuts with transparent backgrounds (round, princess, oval, emerald, pear, marquise, cushion, heart, radiant, asscher), each at 512px and 192px (`-sm`).
- `public/scenes/hero-ivory.webp`: solitaire on ivory silk (home hero).
- `public/scenes/hero-fire.webp`: macro brilliant on black (protection band).
- `public/scenes/workbench.webp`: CAD workbench (Solutions hero).

## 5. Routes

| Route | Plan |
|---|---|
| `/` | **Hero:** full-bleed ivory photo, word reveal, floating gem parallax, two CTAs, trust row. **Stats:** animated counters. **Formats marquee.** **"CAD in, brilliance out":** pinned 3-step story (vitrine). **Spin it yourself:** live 3D ring with swatch dock, lazy-loaded. **Every cut:** horizontal GSAP gallery of the 10 cuts. **Material library:** existing, restyled. **Built for every jewellery business:** animated audience tabs linking to /solutions. **What your buyer sees:** phone mockup. **Protection:** vitrine band over the fire photo. **Pricing. FAQ:** animated accordion. **Final CTA:** gem burst. |
| `/solutions` **(new)** | Workbench hero; anchored blocks for retail jewellers, manufacturers & wholesalers, and CAD designers & studios; workflow; CTA. Features that aren't live yet are marked "coming soon". |
| `/security` **(new)** | How a design is protected, step by step: per-file keys, encrypted chunks, 60-second tokens, domain lock, random part names, per-account watermark; the three protection levels; what we never do. |
| `/contact` **(new)** | Email and WhatsApp cards (from `NEXT_PUBLIC_SUPPORT_EMAIL` / `NEXT_PUBLIC_SUPPORT_WHATSAPP`) and quick help links. No fake form. |
| `/login`, `/register`, `/forgot` | Light card; dark vitrine art panel with the live 3D diamond and floating cuts. All form logic unchanged. |
| `/privacy`, `/terms`, `/export-guide`, `/delete-account` | Light reading layout with a header band. |
| `/dashboard/*`, `/admin/*`, studio | Stay dark (vitrine). Gentle Motion page-enter transition; the welcome banner uses real diamond art. No logic changes. |
| `404` **(new)** | Branded not-found page. |

## 6. Rules kept

- No behaviour or API changes.
- Every page works from 320px with no sideways scroll.
- Keyboard and focus support.
- Reduced motion respected.
- Copy stays truthful: no invented customers, logos or numbers.

## App dashboards v2 (jeweller studio + admin console)

**Goal:** calm, professional working tools that still feel like the brand. Less display chrome, more clarity.

**Audit of v1:** empty desktop top bar (only the avatar); flat sidebar with Help mixed into navigation; poster-sized
serif titles, gold glows and gradients on every card; dark only, with ~40 hard-coded dark colours; tabs and the active
menu item snap instead of moving; the phone burger hides navigation; a new jeweller gets no guidance on what to do next.

**1. Theme engine (light + dark + system).** Light reuses the ivory "Maison" tokens, dark the onyx "Vitrine" tokens.
An inline script sets `<html data-app-theme>` before first paint (no flash, no hydration mismatch). Preference
(`system` by default) lives in localStorage. The switch plays a circular reveal from the toggle (View Transitions API;
instant with reduced motion). New tokens (`--hover`, `--glass`, `--pop`, `--field`, `--side-bg`, `--grid-line`) replace
the hard-coded colours. An `--accent` family is champagne in the studio and ice-blue in the admin console.

**2. Shell.** Grouped sidebar (Workspace / Insights / Account, or Platform for admins) with an active pill that glides
between items. Top bar: breadcrumb, theme toggle, the main action (Upload) and an animated account menu with an
Appearance switch. Phones: the jeweller gets a native-style bottom tab bar with a central Upload button; the admin
keeps the slide-in drawer.

**3. Components.** Quieter cards and KPIs (label, number that counts up, icon chip), one radius and spacing scale,
a shared `Segmented` control with a sliding pill, buttons that press down, the same tables and dialogs in both themes.

**4. Pages.** Dashboard home: a short greeting, plus a "Getting started" checklist until the jeweller has uploaded,
published, added a WhatsApp number and had a first view. Calmer page headers everywhere. Studio editor and admin
pages follow the theme.

**5. Motion rules.** 0.35–0.55 s, ease `cubic-bezier(.22,1,.36,1)`, transform and opacity only, nothing blocks input,
everything respects reduced motion.
