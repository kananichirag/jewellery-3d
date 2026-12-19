import Link from 'next/link';
import { Logo } from '@j3d/ui';
import { BRAND } from '@/lib/config';

export function SiteNav() {
  return (
    <div className="container nav">
      <Link href="/" aria-label={`${BRAND} home`}><Logo name={BRAND} size={30} /></Link>
      <span className="spacer" />
      <Link href="/#features" className="link">Features</Link>
      <Link href="/#protection" className="link">Protection</Link>
      <Link href="/#pricing" className="link">Pricing</Link>
      <Link href="/login" className="link">Log in</Link>
      <Link href="/register" className="btn gold sm">Start free</Link>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="container row" style={{ gap: 24 }}>
        <Logo name={BRAND} size={22} />
        <span>© {new Date().getFullYear()} {BRAND}. Made for jewellers in India.</span>
        <span className="spacer" />
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/export-guide">CAD export guide</Link>
        <Link href="/delete-account">Delete account</Link>
      </div>
    </footer>
  );
}
