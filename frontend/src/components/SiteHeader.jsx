import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useSite } from '../cms/useSite';
import { SafeLink } from '../cms/SectionRenderer';

export default function SiteHeader() {
  const site = useSite();
  const [pages, setPages] = useState([]);
  const [open, setOpen] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const headerRef = useRef(null);

  useEffect(() => {
    axios
      .get('/api/cms/public/navigation')
      .then((r) => setPages(r.data))
      .catch(() => setPages([]));
  }, []);

  useEffect(() => {
    setOpen('');
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setOpen('');
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (!site) return;
    const r = document.documentElement;
    r.style.setProperty('--color-crimson', site.primaryColor);
    r.style.setProperty('--color-gold', site.accentColor);
    r.style.setProperty(
      '--site-font',
      site.fontFamily === 'system'
        ? 'Segoe UI, system-ui, sans-serif'
        : site.fontFamily
    );
  }, [site]);

  if (!site) {
    return (
      <header className="site-header" ref={headerRef}>
        <div className="header-inner">
          <Link to="/" className="brand-link">
            SJLC
          </Link>
          <div className="header-actions">
            <Link to="/contact" className="btn-pill-crimson">
              Contact Us
            </Link>
          </div>
        </div>
      </header>
    );
  }

  const enabledGroups = site.groups.filter((g) => g.enabled);

  return (
    <header className="site-header" ref={headerRef}>
      {site.topBarText && (
        <div className="cms-topbar">
          <SafeLink url={site.topBarUrl}>{site.topBarText}</SafeLink>
        </div>
      )}

      <div className="header-inner">
        <Link to="/" className="brand-link">
          {site.logoUrl ? (
            <img src={site.logoUrl} alt={site.logoAlt} className="brand-logo" />
          ) : (
            site.siteName
          )}
        </Link>

        <nav className="site-nav-wrap" aria-label="Primary navigation">
          <ul className="nav-menu cms-site-nav">
            {enabledGroups.map((g) => {
              const children = pages.filter(
                (p) => p.sectionGroup === g.key && p.slug !== 'home'
              );
              if (g.key === 'HOME') {
                return (
                  <li className="nav-item" key={g.key}>
                    <SafeLink url={g.url || '/'} className="nav-trigger">
                      {g.label}
                    </SafeLink>
                  </li>
                );
              }
              return (
                <li
                  className="nav-item"
                  key={g.key}
                  onMouseEnter={() => setOpen(g.key)}
                  onMouseLeave={() => setOpen('')}
                >
                  {g.url ? (
                    <SafeLink url={g.url} className="nav-trigger">
                      {g.label}
                    </SafeLink>
                  ) : (
                    <button
                      type="button"
                      className="nav-trigger"
                      aria-expanded={open === g.key}
                      onClick={() => setOpen(open === g.key ? '' : g.key)}
                    >
                      {g.label}
                    </button>
                  )}
                  {(children.length > 0 || g.url) && (
                    <div
                      className={
                        'dropdown-panel' +
                        (open === g.key ? ' cms-open-dropdown' : '')
                      }
                    >
                      {children.length > 0 ? (
                        children.map((p) => (
                          <span
                            key={p._id}
                            style={{
                              paddingLeft: p.parentSlug ? 14 : 0,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                            }}
                          >
                            {p.parentSlug && (
                              <span
                                className="cms-subpage-arrow"
                                aria-hidden="true"
                              >
                                ↳
                              </span>
                            )}
                            <SafeLink url={p.externalUrl || '/page/' + p.slug}>
                              {p.menuLabel || p.title}
                            </SafeLink>
                          </span>
                        ))
                      ) : (
                        <SafeLink url={g.url}>
                          {site.overviewLabel || 'Overview'}
                        </SafeLink>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="header-actions">
          <Link to="/contact" className="btn-pill-crimson header-portal-btn">
            Contact Us
          </Link>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-drawer">
          <ul className="mobile-nav-list">
            {enabledGroups.map((g) => {
              const children = pages.filter(
                (p) => p.sectionGroup === g.key && p.slug !== 'home'
              );
              if (g.key === 'HOME') {
                return (
                  <li key={g.key} className="mobile-nav-item">
                    <SafeLink url={g.url || '/'} className="mobile-nav-link">
                      {g.label}
                    </SafeLink>
                  </li>
                );
              }
              return (
                <li key={g.key} className="mobile-nav-item">
                  <button
                    type="button"
                    className="mobile-nav-link mobile-nav-toggle"
                    aria-expanded={open === g.key}
                    onClick={() => setOpen(open === g.key ? '' : g.key)}
                  >
                    <span>{g.label}</span>
                    <span>{open === g.key ? '−' : '+'}</span>
                  </button>
                  {open === g.key && (
                    <div className="mobile-subnav">
                      {g.url && (
                        <SafeLink url={g.url} className="mobile-subnav-link">
                          {site.overviewLabel || 'Overview'}
                        </SafeLink>
                      )}
                      {children.map((p) => (
                        <SafeLink
                          key={p._id}
                          url={p.externalUrl || '/page/' + p.slug}
                          className="mobile-subnav-link"
                          style={{
                            paddingLeft: p.parentSlug ? 24 : undefined,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          {p.parentSlug && (
                            <span
                              className="cms-subpage-arrow"
                              aria-hidden="true"
                            >
                              ↳
                            </span>
                          )}
                          <span>{p.menuLabel || p.title}</span>
                        </SafeLink>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="mobile-drawer-footer">
            <Link to="/contact" className="btn-pill-crimson">
              Contact Us
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}