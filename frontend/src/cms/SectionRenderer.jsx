import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import EventCalendar from './EventCalendar';
import SubNav from './SubNav';

export function SafeLink({ url, children, className }) {
  if (!url) return <span className={className}>{children}</span>;
  if (/^\/(?!\/)[^\\]*$/.test(url)) return <Link className={className} to={url}>{children}</Link>;
  if (/^(https:\/\/|mailto:|tel:)/i.test(url)) return <a className={className} href={url} rel="noreferrer">{children}</a>;
  return <span>{children}</span>;
}

const Buttons = ({ items = [] }) => (
  <div className="cms-public-buttons">
    {items
      .filter((b) => b.label && b.url)
      .map((b, i) => (
        <SafeLink
          key={i}
          url={b.url}
          className={'btn ' + (b.style === 'outline' ? 'btn-outline' : 'btn-primary')}
        >
          {b.label}
        </SafeLink>
      ))}
  </div>
);

function Picture({ url, alt = '', className }) {
  return url && /^(\/[^/]|https:\/\/)/i.test(url) ? (
    <img className={className} src={url} alt={alt} />
  ) : null;
}

function RichText({ text = '' }) {
  if (!text) return null;
  const parts = String(text).split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (linkMatch) {
          return (
            <SafeLink key={i} url={linkMatch[2]} className="cms-inline-link">
              {linkMatch[1]}
            </SafeLink>
          );
        }
        const boldMatch = part.match(/^\*\*([^*]+)\*\*$/);
        if (boldMatch) {
          return <strong key={i}>{boldMatch[1]}</strong>;
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

function formatEventDateUpper(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d
    .toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
    .toUpperCase();
}

function formatEventTimeRange(start, end) {
  const s = (start || '').trim().toUpperCase();
  const e = (end || '').trim().toUpperCase();
  if (s && e) return `${s} - ${e}`;
  return s || e || '';
}

function Feed({ data, type }) {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const isEvent = type === 'EVENTS';

  useEffect(() => setPage(1), [data.department, data.category, data.limit]);

  useEffect(() => {
    let live = true;
    setError('');

    if (isEvent) {
      Promise.all([
        axios
          .get('/api/public/events', {
            params: {
              dept: data.department,
              limit: 50,
              page,
              upcoming: data.upcoming ? 'true' : 'false',
            },
          })
          .catch(() => ({ data: [] })),
        axios.get('/api/public/page/church-events').catch(() => ({ data: null })),
      ])
        .then(([eventsRes, pageRes]) => {
          if (!live) return;

          const apiEvents = Array.isArray(eventsRes.data) ? eventsRes.data : [];

          // Pull inline events from the Church Events page's CALENDAR section
          const calSection = pageRes.data?.sections?.find((s) => s.type === 'CALENDAR');
          const inlineEvents = (calSection?.data?.events || []).map((ev, idx) => ({
            ...ev,
            _id: `inline-${idx}`,
          }));

          const merged = [...apiEvents, ...inlineEvents];

          // Only show events on the Home page that have an uploaded image
          const withImage = merged.filter((ev) => {
            const img = ev.imageUrl || ev.image || ev.mediaUrl || '';
            return typeof img === 'string' && img.trim() !== '';
          });

          setRows(withImage.slice(0, data.limit || 3));
          setTotal(withImage.length);
        })
        .catch(() => live && setError('Content could not be loaded.'));
    } else {
      axios
        .get('/api/public/posts', {
          params: {
            dept: data.department,
            limit: data.limit,
            page,
            category: data.category,
          },
        })
        .then((r) => {
          if (!live) return;
          const incoming = Array.isArray(r.data) ? r.data : [];
          setRows(incoming);
          setTotal(Number(r.headers['x-total-count'] || incoming.length));
        })
        .catch(() => live && setError('Content could not be loaded.'));
    }

    return () => {
      live = false;
    };
  }, [isEvent, data.department, data.category, data.limit, data.upcoming, page]);

  if (isEvent) {
    return (
      <section className="container cms-public-section cms-home-events">
        {data.heading && <h2 className="cms-home-events-heading">{data.heading}</h2>}

        {error ? (
          <p role="alert" className="cms-home-events-status">{error}</p>
        ) : rows.length === 0 ? (
          <p className="cms-home-events-status">
            {data.emptyMessage || 'No events published.'}
          </p>
        ) : (
          <div className="cms-home-events-grid">
            {rows.map((r) => {
              const imgUrl = r.imageUrl || r.image || r.mediaUrl || '';
              const dateText = formatEventDateUpper(r.eventDate);
              const timeText = formatEventTimeRange(r.startTime, r.endTime);
              const descText = (r.description || r.summary || '').trim();
              const shortDesc =
                descText.length > 155 ? `${descText.slice(0, 155).trim()} ...` : descText;

              return (
                <article className="cms-home-event-card" key={r._id}>
                  <div className="cms-home-event-media">
                    <Picture
                      url={imgUrl}
                      alt={r.title}
                      className="cms-home-event-img"
                    />
                  </div>

                  <h3 className="cms-home-event-title">{r.title}</h3>

                  <div className="cms-home-event-meta">
                    <span>{dateText}</span>
                    <span>{timeText}</span>
                  </div>

                  {r.location && (
                    <div className="cms-home-event-location">
                      <span>LOCATION: {r.location}</span>
                      {r.mapUrl ? (
                        <a
                          href={r.mapUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="View Map"
                          className="cms-home-event-pin"
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" />
                            <circle cx="12" cy="10" r="3" />
                          </svg>
                        </a>
                      ) : (
                        <span className="cms-home-event-pin">
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" />
                            <circle cx="12" cy="10" r="3" />
                          </svg>
                        </span>
                      )}
                    </div>
                  )}

                  <p className="cms-home-event-desc">
                    {shortDesc || 'Join us for this upcoming event at St. John’s Lutheran Church.'}
                  </p>

                  <div className="cms-home-event-actions">
                    <SafeLink
                      url={String(r._id).startsWith('inline-') ? '/page/church-events' : '/events/' + r._id}
                      className="btn btn-primary cms-home-event-btn"
                    >
                      {data.buttonLabel || 'LEARN MORE'}
                    </SafeLink>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="container cms-public-section">
      {data.heading && <h2>{data.heading}</h2>}
      {error ? (
        <p role="alert">{error}</p>
      ) : rows.length === 0 ? (
        <p>{data.emptyMessage}</p>
      ) : (
        <div className="cms-public-cards cms-public-cards--auto">
          {rows.map((r) => (
            <article className="card" key={r._id}>
              <Picture url={r.imageUrl || data.fallbackImage} alt={r.title} />
              <h3>{r.title}</h3>
              <p>{r.speakerOrAuthor}</p>
              <p>{(r.description || r.summary || r.body || '').slice(0, 180)}</p>
              <SafeLink className="btn btn-primary" url={'/posts/' + r._id}>
                {data.buttonLabel}
              </SafeLink>
            </article>
          ))}
        </div>
      )}
      {total > data.limit && (
        <div className="cms-toolbar">
          <button disabled={page === 1} onClick={() => setPage((x) => x - 1)}>
            Previous
          </button>
          <span>Page {page}</span>
          <button
            disabled={page * data.limit >= total}
            onClick={() => setPage((x) => x + 1)}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}

function Section({ s, isHome = false }) {
  const d = s.data || {};
  const alignment = d.alignment || 'left';
  const alignClass = `cms-align-${alignment}`;

  switch (s.type) {
    case 'HERO': {
      const heroContent = (
        <section
          className={
            'cms-public-hero ' +
            (!d.heading && !d.subtitle ? 'image-only ' : '') +
            alignClass +
            (d.url ? ' is-clickable' : '')
          }
          style={{ '--hero-min-height': d.height ? `${d.height}px` : undefined }}
        >
          <Picture url={d.imageUrl} alt={d.imageAlt} className="cms-hero-image" />
          {(d.heading || d.subtitle || d.buttons?.length > 0) && (
            <div className="cms-hero-content">
              {d.heading && <h1>{d.heading}</h1>}
              {d.subtitle && <p>{d.subtitle}</p>}
              <Buttons items={d.buttons} />
            </div>
          )}
        </section>
      );

      return d.url ? (
        <SafeLink url={d.url} className="cms-hero-link">
          {heroContent}
        </SafeLink>
      ) : (
        heroContent
      );
    }

    case 'WORSHIP':
      return (
        <section className="container cms-worship">
          <h2>{d.heading}</h2>
          <p className="cms-prose">
            <SafeLink url={d.mapUrl}>{d.address}</SafeLink>
          </p>
          <div className="cms-toolbar">
            {d.times?.map((t, i) => (
              <div key={i}>
                <strong>{t.day}</strong>
                <div>{t.time}</div>
              </div>
            ))}
          </div>
        </section>
      );

    case 'TEXT':
      return (
        <section className={`container cms-public-section ${alignClass}`}>
          {d.heading && <h2>{d.heading}</h2>}
          <div className="cms-prose">{d.body}</div>
          <Buttons items={d.buttons} />
        </section>
      );

    case 'IMAGE':
      return (
        <figure className="container cms-public-section">
          {d.url ? (
            <SafeLink url={d.url}>
              <Picture url={d.imageUrl} alt={d.imageAlt} />
            </SafeLink>
          ) : (
            <Picture url={d.imageUrl} alt={d.imageAlt} />
          )}
          <figcaption>{d.caption}</figcaption>
        </figure>
      );

    case 'CARDS':
      if (isHome && !d.heading) {
        return (
          <section className="cms-feature-strip-wrap">
            <div
              className={`cms-feature-strip cms-feature-strip--cols-${d.columns || 3}`}
            >
              {d.items?.map((c, i) => (
                <article className="cms-feature-tile" key={i}>
                  <Picture
                    url={c.imageUrl}
                    alt={c.imageAlt || c.title}
                    className="cms-feature-tile-img"
                  />
                  <div className="cms-feature-tile-overlay" />
                  <div className="cms-feature-tile-content">
                    <h3>{c.title}</h3>
                    <div className="cms-feature-tile-reveal">
                      <div className="cms-feature-tile-reveal-inner">
                        {c.body && <p className="cms-prose">{c.body}</p>}
                        {c.url && (
                          <SafeLink
                            className="cms-feature-tile-btn"
                            url={c.url}
                          >
                            {c.buttonLabel || c.title}
                          </SafeLink>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      }

      return (
        <section className="container cms-public-section">
          {d.heading && <h2>{d.heading}</h2>}
          <div
            className={`cms-public-cards cms-public-cards--cols-${d.columns || 3}`}
          >
            {d.items?.map((c, i) => (
              <article className="card" key={i}>
                <Picture url={c.imageUrl} alt={c.imageAlt} />
                <h3>{c.title}</h3>
                <p className="cms-prose">{c.body}</p>
                {c.url && (
                  <SafeLink className="btn btn-primary" url={c.url}>
                    {c.buttonLabel || c.title}
                  </SafeLink>
                )}
              </article>
            ))}
          </div>
        </section>
      );

    case 'LINKS':
      return (
        <section className="container cms-public-section">
          <h2>{d.heading}</h2>
          <p className="cms-prose">{d.body}</p>
          {d.items?.map((l, i) => (
            <div className="card" key={i}>
              <SafeLink url={l.url}>{l.label}</SafeLink>
              <p>{l.description}</p>
            </div>
          ))}
        </section>
      );

    case 'TWO_COLUMN':
      return (
        <section className="container cms-public-section cms-two-col">
          {d.heading && <h2 className="cms-two-col-heading">{d.heading}</h2>}
          <div className="cms-two-col-grid">
            {/* Left Column */}
            <div className="cms-two-col-item">
              {d.leftHeading && (
                <h3 className="cms-two-col-subheading">{d.leftHeading}</h3>
              )}
              {d.leftBody && (
                <div className="cms-prose">
                  <RichText text={d.leftBody} />
                </div>
              )}
              {d.leftBullets?.length > 0 && (
                <ul className="cms-two-col-list">
                  {d.leftBullets.map((item, idx) => (
                    <li key={idx}>
                      <RichText text={item.text} />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Right Column */}
            <div className="cms-two-col-item">
              {d.rightHeading && (
                <h3 className="cms-two-col-subheading">{d.rightHeading}</h3>
              )}
              {d.rightBody && (
                <div className="cms-prose">
                  <RichText text={d.rightBody} />
                </div>
              )}
              {d.rightBullets?.length > 0 && (
                <ul className="cms-two-col-list">
                  {d.rightBullets.map((item, idx) => (
                    <li key={idx}>
                      <RichText text={item.text} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      );

    case 'SCHEDULE':
      return (
        <section className="container cms-public-section">
          <h2>{d.heading}</h2>
          <table className="table">
            <thead>
              <tr>
                <th>{d.leftLabel}</th>
                <th>{d.rightLabel}</th>
              </tr>
            </thead>
            <tbody>
              {d.rows?.map((r, i) => (
                <tr key={i}>
                  <td>{r.label}</td>
                  <td>{r.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      );

    case 'SCHEDULE_GROUPS':
    case 'CHRISTMAS_SCHEDULE':
      return (
        <section className="container cms-public-section cms-schedule-groups">
          {d.heading && <h2 className="cms-schedule-heading">{d.heading}</h2>}
          {(d.groups || []).map((group, gIdx) => (
            <div className="cms-schedule-group" key={gIdx}>
              <h3 className="cms-schedule-date">{group.dateLabel}</h3>
              {(group.entries || []).map((entry, eIdx) => (
                <div className="cms-schedule-row" key={eIdx}>
                  <span className="cms-schedule-time">{entry.time}</span>
                  <span>{entry.label}</span>
                </div>
              ))}
            </div>
          ))}
        </section>
      );

    case 'CONTACT':
      return (
        <section className="container cms-public-section">
          <h2>{d.heading}</h2>
          <p className="cms-prose">
            <SafeLink url={d.mapUrl}>{d.address}</SafeLink>
          </p>
          <p>{d.phone}</p>
          <p>{d.email}</p>
          <Buttons items={d.buttons} />
        </section>
      );

    case 'EVENTS':
    case 'POSTS':
      return <Feed data={d} type={s.type} />;

    case 'CALENDAR':
      return <EventCalendar data={d} />;

    default:
      return null;
  }
}

function WorshipCard({ data }) {
  const d = data || {};
  return (
    <aside className="worship-card">
      <div className="worship-card-label">{d.heading || 'WORSHIP'}</div>
      {d.address && (
        <div className="worship-card-address">
          <SafeLink url={d.mapUrl}>{d.address}</SafeLink>
        </div>
      )}
      {Array.isArray(d.times) && d.times.length > 0 && (
        <div className="worship-times">
          {d.times.map((t, i) => (
            <div className="worship-time-col" key={i}>
              <div className="worship-day">{t.day}</div>
              <div className="worship-hour">{t.time}</div>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}

export default function SectionRenderer({ sections = [], page = null }) {
  const enabled = sections.filter((s) => s.enabled);
  const isHome = !page || page.slug === 'home' || page.sectionGroup === 'HOME';
  const heroIndex = enabled.findIndex((s) => s.type === 'HERO');

  const blocks = [];
  for (let i = 0; i < enabled.length; i += 1) {
    const s = enabled[i];
    const next = enabled[i + 1];
    if (s.type === 'HERO' && next?.type === 'WORSHIP') {
      blocks.push(
        <div key={s.id}>
          <div className="hero-wrapper">
            <Section s={s} />
            <WorshipCard data={next.data} />
          </div>
          {!isHome && i === heroIndex && (
            <SubNav
              sectionGroup={page.sectionGroup}
              activeSlug={page.slug}
            />
          )}
        </div>
      );
      i += 1;
    } else {
      blocks.push(
        <div key={s.id}>
          <Section s={s} isHome={isHome} />
          {!isHome && i === heroIndex && (
            <SubNav
              sectionGroup={page.sectionGroup}
              activeSlug={page.slug}
            />
          )}
        </div>
      );
    }
  }

  return (
    <>
      {blocks}
      {!isHome && heroIndex === -1 && (
        <SubNav
          sectionGroup={page.sectionGroup}
          activeSlug={page.slug}
        />
      )}
    </>
  );
}