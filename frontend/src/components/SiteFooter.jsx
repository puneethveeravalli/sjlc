import { Link } from 'react-router-dom';
import { useSite } from '../cms/useSite';

export default function SiteFooter() {
  const site = useSite();
  const social = {
    ccb: site?.socialCcb,
    facebook: site?.socialFacebook,
    youtube: site?.socialYouTube,
    instagram: site?.socialInstagram,
    email: site?.socialEmail,
  };

  const emailHref = social.email
    ? social.email.startsWith('mailto:')
      ? social.email
      : `mailto:${social.email}`
    : '';

  return (
    <footer className="sjlc-footer">
      {/* Social Icons Band */}
      <div className="sjlc-footer-social-band">
        <div className="sjlc-footer-social-row">
          {social.ccb && (
            <a
              href={social.ccb}
              target="_blank"
              rel="noreferrer"
              className="sjlc-footer-icon-link"
              aria-label="CCB"
            >
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="9.5" cy="12" r="4.5" />
                <circle cx="14.5" cy="12" r="4.5" />
              </svg>
            </a>
          )}

          {social.facebook && (
            <a
              href={social.facebook}
              target="_blank"
              rel="noreferrer"
              className="sjlc-footer-icon-link"
              aria-label="Facebook"
            >
              <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor">
                <path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H7v3h3v6h3v-6h3l1-3h-4v-2c0-.6.4-1 1-1z" />
              </svg>
            </a>
          )}

          {social.youtube && (
            <a
              href={social.youtube}
              target="_blank"
              rel="noreferrer"
              className="sjlc-footer-icon-link"
              aria-label="YouTube"
            >
              <svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor">
                <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z" />
              </svg>
            </a>
          )}

          {social.instagram && (
            <a
              href={social.instagram}
              target="_blank"
              rel="noreferrer"
              className="sjlc-footer-icon-link"
              aria-label="Instagram"
            >
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
              </svg>
            </a>
          )}

          {emailHref && (
            <a
              href={emailHref}
              className="sjlc-footer-icon-link"
              aria-label="Email"
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="M3 7l9 6 9-6" />
              </svg>
            </a>
          )}
        </div>
      </div>

      {/* Bottom Brand Band */}
      <div className="sjlc-footer-bottom-band">
        <div className="container sjlc-footer-bottom-inner">
          <div className="sjlc-footer-brand-row">
            <span className="sjlc-footer-line" />
            <Link to="/" className="sjlc-footer-brand">
              {site?.logoUrl ? (
                <img src={site.logoUrl} alt={site.logoAlt || 'SJLC'} className="sjlc-footer-logo" />
              ) : (
                <span className="sjlc-footer-brand-title">{site?.siteName || "St. John's"}</span>
              )}
            </Link>
            <span className="sjlc-footer-line" />
          </div>

          <p className="sjlc-footer-contact">
            <span>{site?.address || '5952 Franconia Road, Alexandria, VA 22310'}</span>
            <Link to="/login" className="sjlc-footer-admin-pill">
              Admin Login
            </Link>
          </p>
          <p className="sjlc-footer-copy">
            © {new Date().getFullYear()} {site?.siteName || "St. John's Lutheran Church"}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}