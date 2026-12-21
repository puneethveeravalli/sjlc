import { Link } from 'react-router-dom';

export default function SiteFooter({ settings = {} }) {
  const year = new Date().getFullYear();
  const address = settings.address || '5952 Franconia Road, Alexandria, VA 22310';
  const phone = settings.phone || '(703) 971-2210';
  const email = settings.email || 'office@sjlc.com';
  const logoUrl = settings.logoUrl || '/images/sjlc-wordmark.png';

  return (
    <footer className="sjlc-footer">
      {/* Top Band: Social & Live Icons */}
      <div className="sjlc-footer-social-band">
        <div className="container sjlc-footer-social-row">
          {/* Live Stream (58px) */}
          <a
            href={settings.liveUrl || 'https://www.sjlc.com/live'}
            target="_blank"
            rel="noreferrer"
            aria-label="Watch Live"
            className="sjlc-footer-icon-link sjlc-footer-icon-link--special"
          >
            <svg width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="13" cy="14" r="6.5" />
              <circle cx="19" cy="16" r="6.5" />
              <circle cx="14" cy="19.5" r="5" />
            </svg>
          </a>

          {/* Facebook (53px) */}
          <a
            href={settings.facebookUrl || 'https://www.facebook.com'}
            target="_blank"
            rel="noreferrer"
            aria-label="Facebook"
            className="sjlc-footer-icon-link"
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
              <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
            </svg>
          </a>

          {/* YouTube (53px) */}
          <a
            href={settings.youtubeUrl || 'https://www.youtube.com'}
            target="_blank"
            rel="noreferrer"
            aria-label="YouTube"
            className="sjlc-footer-icon-link"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
              <path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8zM9.6 15.6V8.4l6.25 3.6-6.25 3.6z" />
            </svg>
          </a>

          {/* Instagram (53px) */}
          <a
            href={settings.instagramUrl || 'https://www.instagram.com'}
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram"
            className="sjlc-footer-icon-link"
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
              <circle cx="12" cy="12" r="4.2" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
            </svg>
          </a>

          {/* Email (53px) */}
          <a
            href={`mailto:${email}`}
            aria-label="Email us"
            className="sjlc-footer-icon-link"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
              <path d="M3 7l9 6 9-6" />
            </svg>
          </a>
        </div>
      </div>

      {/* Bottom Band: Logo with Horizontal Lines + Address, Admin Login & Credit */}
      <div className="sjlc-footer-bottom-band">
        <div className="container sjlc-footer-bottom-inner">
          <div className="sjlc-footer-brand-row">
            <span className="sjlc-footer-line" />
            <Link to="/" className="sjlc-footer-brand">
              <img
                src={logoUrl}
                alt="St. John's Lutheran Church"
                className="sjlc-footer-logo"
              />
            </Link>
            <span className="sjlc-footer-line" />
          </div>

          <p className="sjlc-footer-contact">
            <span>
              {address}, {phone},{' '}
              <a href={`mailto:${email}`} className="sjlc-footer-contact-link">
                {email}
              </a>
            </span>

            <Link to="/login" className="sjlc-footer-admin-pill">
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              Admin Login
            </Link>
          </p>

         <p className="sjlc-footer-copy">
            © {year} St. John&apos;s Lutheran Church.
          </p>

          <p className="sjlc-footer-dev-credit">
            Website developed and managed by{' '}
            <a
              href="https://nuhvin.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="sjlc-footer-accent-link"
            >
              Nuhvin Global Services Pvt. Ltd.
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}