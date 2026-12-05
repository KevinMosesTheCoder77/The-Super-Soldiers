import Link from "next/link";
import { LogoMark } from "./Icons";
export default function SiteHeader({ active }) {
    return (<header className="ss-dark">
      <div className="ss-container ss-header-inner">
        <Link href="/" className="ss-logo">
          <LogoMark />
          <span className="ss-logo-text">SkinSight</span>
          <span className="ss-badge">Research prototype</span>
        </Link>
        <nav className="ss-nav" aria-label="Main">
          <Link href="/" aria-current={active === "home" ? "page" : undefined}>Home</Link>
          <Link href="/analyze" aria-current={active === "analyze" ? "page" : undefined}>Analyze</Link>
          <Link href="/#guide">Learn</Link>
          <Link href="/#results">Model Performance</Link>
          <Link href="/#about">About</Link>
        </nav>
      </div>
    </header>);
}
