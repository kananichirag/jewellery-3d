export const API = process.env.NEXT_PUBLIC_API_ORIGIN ?? 'http://localhost:4000';
export const VIEWER = process.env.NEXT_PUBLIC_VIEWER_ORIGIN ?? 'http://localhost:5173';
export const BRAND = process.env.NEXT_PUBLIC_BRAND_NAME ?? 'GemOrbi';
/** The company behind the product (footer credit, JSON-LD, llms.txt). */
export const COMPANY = { name: 'LKR Code Orbit', url: 'https://www.lkrcodeorbit.tech' };
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? '';
/** Optional WhatsApp number for the public Contact page and footer: digits only, with country code (e.g. 919876543210). */
export const SUPPORT_WHATSAPP = (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? '').replace(/\D/g, '');
