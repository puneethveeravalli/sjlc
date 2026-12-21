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

function toSlug(text = '') {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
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
function getEmbedUrl(url = '') {
  const yt = String(url).match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;

  const vm = String(url).match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;

  return null;
}

function formatEventTimeRange(start, end) {
  const s = (start || '').trim().toUpperCase();
  const e = (end || '').trim().toUpperCase();
  if (s && e) return `${s} - ${e}`;
  return s || e || '';
}

function Feed({ data, type, isHome = false }) {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filterKey, setFilterKey] = useState('ALL');
  const [filterValue, setFilterValue] = useState('');
  const isEvent = type === 'EVENTS';
  const isSermon =
    type === 'POSTS' && (data.category || 'SERMON').toUpperCase() === 'SERMON';
    const isBlog = type === 'POSTS' && (data.category || '').toUpperCase() === 'BLOG';
    const isNewsletter =
    type === 'POSTS' && (data.category || '').toUpperCase() === 'NEWSLETTER';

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
          const calSection = pageRes.data?.sections?.find((s) => s.type === 'CALENDAR');
          const inlineEvents = (calSection?.data?.events || []).map((ev, idx) => ({
            ...ev,
            _id: `inline-${idx}`,
          }));

          const merged = [...apiEvents, ...inlineEvents];
          const withImage = merged.filter((ev) => {
            const img = ev.imageUrl || ev.image || ev.mediaUrl || '';
            return typeof img === 'string' && img.trim() !== '';
          });

          setRows(withImage.slice(0, data.limit || 3));
          setTotal(withImage.length);
        })
        .catch(() => live && setError('Content could not be loaded.'));
    } else {
      Promise.all([
        axios
          .get('/api/public/posts', {
            params: {
              dept: data.department,
              limit: isHome ? 1 : data.limit,
              page,
              category: data.category,
            },
          })
          .catch(() => ({ data: [], headers: {} })),
        isHome
          ? axios.get('/api/public/page/sermons').catch(() => ({ data: null }))
          : Promise.resolve({ data: null }),
      ])
        .then(([r, sermonsPageRes]) => {
          if (!live) return;
          const apiPosts = Array.isArray(r.data) ? r.data : [];

          const pageInline = isHome
            ? sermonsPageRes?.data?.sections?.find((s) => s.type === 'POSTS')?.data?.items || []
            : [];
          const rawInline =
            Array.isArray(data.items) && data.items.length > 0 ? data.items : pageInline;

          const inlinePosts = (Array.isArray(rawInline) ? rawInline : [])
            .filter((item) => item && item.title)
            .map((item, idx) => ({
              ...item,
              _id: item._id || `inline-post-${idx}`,
              category: item.category || data.category || 'SERMON',
            }));

          const merged = [...apiPosts, ...inlinePosts];

          if (isHome) {
            // Sort newest first so the latest added/updated sermon always appears on Home
            const latest = [...merged].sort((a, b) => {
              const dateA = new Date(a.publishedDate || a.updatedAt || a.createdAt || 0).getTime();
              const dateB = new Date(b.publishedDate || b.updatedAt || b.createdAt || 0).getTime();
              return dateB - dateA;
            });
            setRows(latest.slice(0, 1)); // ALWAYS strictly 1 row on Home page
          } else {
            setRows(merged);
          }

          setTotal(
            Number(r.headers?.['x-total-count'] || apiPosts.length) + inlinePosts.length
          );
        })
        .catch(() => {
          if (!live) return;
          const inlinePosts = (Array.isArray(data.items) ? data.items : [])
            .filter((item) => item && item.title)
            .map((item, idx) => ({
              ...item,
              _id: item._id || `inline-post-${idx}`,
              category: item.category || data.category || 'SERMON',
            }));
          if (inlinePosts.length > 0) {
            setRows(isHome ? inlinePosts.slice(0, 1) : inlinePosts);
            setTotal(inlinePosts.length);
          } else {
            setError('Content could not be loaded.');
          }
        });
    }

    return () => {
      live = false;
    };
  }, [isEvent, isHome, data.department, data.category, data.limit, data.upcoming, data.items, page]);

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
  // BLOGS PAGE: 3-column image card grid
  if (isBlog) {
    return (
      <section className="container cms-blog-section">
        {data.heading && <h2 className="cms-blog-heading">{data.heading}</h2>}

        {error ? (
          <p role="alert">{error}</p>
        ) : rows.length === 0 ? (
          <p className="cms-sermons-empty">
            {data.emptyMessage || 'No blog posts published.'}
          </p>
        ) : (
          <div className="cms-blog-grid">
            {rows.map((r) => {
              const isInline = String(r._id).startsWith('inline-post-');
              const detailProps = {
                to: `/posts/${r._id}`,
                state: isInline ? { post: r } : undefined,
              };

              return (
                <article className="cms-blog-card" key={r._id}>
                  <Link {...detailProps} className="cms-blog-card-img-link">
                    <Picture
                      url={r.imageUrl}
                      alt={r.title}
                      className="cms-blog-card-img"
                    />
                  </Link>

                  <h3 className="cms-blog-card-title">
                    <Link {...detailProps}>{r.title}</Link>
                  </h3>

                  {(r.summary || r.body) && (
                    <p className="cms-blog-card-summary">
                      {r.summary ||
                        (r.body.length > 140
                          ? `${r.body.slice(0, 140).trim()}...`
                          : r.body)}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    );
  }
  // NEWSLETTERS / ARCHIVED MIDWEEK UPDATES: 3-column grouped by Year
  if (isNewsletter) {
    // Group items by year (descending: 2026, 2025, 2024...)
    const byYear = rows.reduce((acc, r) => {
      const rawDate = r.publishedDate || r.publishedAt || r.createdAt;
      const dObj = rawDate ? new Date(rawDate) : null;
      const year =
        dObj && !Number.isNaN(dObj.getTime())
          ? String(dObj.getFullYear())
          : (r.title || '').match(/\b(20\d{2})\b/)?.[1] || 'Updates';

      if (!acc[year]) acc[year] = { year, cover: '', items: [] };
      if (!acc[year].cover && r.imageUrl) acc[year].cover = r.imageUrl;
      acc[year].items.push(r);
      return acc;
    }, {});

    const yearGroups = Object.values(byYear).sort((a, b) => b.year.localeCompare(a.year));

    // Sort items inside each year newest-first
    yearGroups.forEach((g) => {
      g.items.sort((a, b) => {
        const da = new Date(a.publishedDate || a.publishedAt || a.createdAt || 0).getTime();
        const db = new Date(b.publishedDate || b.publishedAt || b.createdAt || 0).getTime();
        return db - da;
      });
    });

    return (
      <section className="container cms-updates-section">
        {data.heading && <h2 className="cms-updates-heading">{data.heading}</h2>}

        {error ? (
          <p role="alert">{error}</p>
        ) : yearGroups.length === 0 ? (
          <p className="cms-sermons-empty">
            {data.emptyMessage || 'No newsletters published.'}
          </p>
        ) : (
          <div className="cms-updates-grid">
            {yearGroups.map((group) => (
              <div className="cms-updates-col" key={group.year}>
                {group.cover && (
                  <div className="cms-updates-cover">
                    <Picture url={group.cover} alt={`${group.year} Midweek Updates`} />
                  </div>
                )}

                <h3 className="cms-updates-year-title">
                  {group.year} Midweek Updates
                </h3>

                <ul className="cms-updates-list">
                  {group.items.map((item) => {
                    const rawDate = item.publishedDate || item.publishedAt || item.createdAt;
                    const dObj = rawDate ? new Date(rawDate) : null;
                    const label =
                      dObj && !Number.isNaN(dObj.getTime())
                        ? dObj.toLocaleDateString('en-US', {
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : item.title;

                    return (
                      <li key={item._id}>
                        {item.mediaUrl ? (
                          <a
                            href={item.mediaUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="cms-updates-link"
                          >
                            {label}
                          </a>
                        ) : (
                          <Link
                            to={`/posts/${item._id}`}
                            state={
                              String(item._id).startsWith('inline-post-')
                                ? { post: item }
                                : undefined
                            }
                            className="cms-updates-link"
                          >
                            {label}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  // HOME PAGE: Strictly 1 Split-Banner "Current Series / Featured Sermon" row
  if (!isEvent && isHome) {
    return (
      <section className="cms-home-sermons">
        {error ? (
          <p role="alert" className="container cms-home-events-status">{error}</p>
        ) : rows.length === 0 ? null : (
          rows.slice(0, 1).map((r) => {
            const rawDate = r.publishedDate || r.publishedAt || r.createdAt;
            const dObj = rawDate ? new Date(rawDate) : null;
            const dateStr =
              dObj && !Number.isNaN(dObj.getTime())
                ? dObj
                    .toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                    .toUpperCase()
                : '';

            const isInline = String(r._id).startsWith('inline-post-');
            const detailProps = {
              to: `/posts/${r._id}`,
              state: isInline ? { post: r } : undefined,
            };

            return (
              <div className="cms-featured-sermon-row" key={r._id}>
                {/* Left Half: Blurred Background + Crisp Foreground Image */}
                <div className="cms-featured-sermon-left">
                  {r.imageUrl && (
                    <div
                      className="cms-featured-sermon-blur"
                      style={{ backgroundImage: `url("${r.imageUrl}")` }}
                    />
                  )}
                  <div className="cms-featured-sermon-left-inner">
                    <div className="cms-current-series-label">
                      <span className="cms-current-series-line" />
                      <span>CURRENT SERIES</span>
                    </div>

                    <Link {...detailProps} className="cms-featured-sermon-card-link">
                      {r.imageUrl && (
                        <img
                          src={r.imageUrl}
                          alt={r.title}
                          className="cms-featured-sermon-card-img"
                        />
                      )}
                    </Link>
                  </div>
                </div>

                {/* Right Half: Dark Panel with Featured Sermon Info */}
                <Link {...detailProps} className="cms-featured-sermon-right">
                  <div className="cms-featured-badge-wrap">
                    <span className="cms-featured-badge-line" />
                    <span className="cms-featured-badge">FEATURED SERMON</span>
                    <span className="cms-featured-badge-line" />
                  </div>
                  <h2 className="cms-featured-sermon-title">{r.title}</h2>
                  <p className="cms-featured-sermon-meta">
                    {[
                      dateStr && `FROM ${dateStr}`,
                      r.speakerOrAuthor && r.speakerOrAuthor.toUpperCase(),
                    ]
                      .filter(Boolean)
                      .join(' | ')}
                  </p>
                </Link>
              </div>
            );
          })
        )}
      </section>
    );
  }

  // Filter values for the active filter tab
  const filteredRows = rows.filter((r) => {
    if (filterKey === 'ALL' || !filterValue) return true;
    const val = filterValue.toLowerCase();
    if (filterKey === 'SERIES') return (r.series || '').toLowerCase() === val;
    if (filterKey === 'TOPIC') return (r.topic || '').toLowerCase() === val;
    if (filterKey === 'SCRIPTURE') return (r.scripture || '').toLowerCase() === val;
    if (filterKey === 'PREACHER') return (r.speakerOrAuthor || '').toLowerCase() === val;
    if (filterKey === 'CATEGORY') return (r.category || '').toLowerCase() === val;
    return true;
  });

  const filterOptions =
    filterKey === 'ALL'
      ? []
      : [
          ...new Set(
            rows
              .map((r) => {
                if (filterKey === 'SERIES') return r.series;
                if (filterKey === 'TOPIC') return r.topic;
                if (filterKey === 'SCRIPTURE') return r.scripture;
                if (filterKey === 'PREACHER') return r.speakerOrAuthor;
                if (filterKey === 'CATEGORY') return r.category;
                return '';
              })
              .filter(Boolean)
          ),
        ].sort();

  return (
    <section className="container cms-sermons-section">
      {data.heading && <h2 className="cms-sermons-heading">{data.heading}</h2>}

      {/* Filter Bar */}
     {isSermon && (
        <div className="cms-sermons-filters">
        <button
          type="button"
          className={`cms-filter-btn ${filterKey === 'ALL' ? 'is-active' : ''}`}
          onClick={() => {
            setFilterKey('ALL');
            setFilterValue('');
          }}
        >
          ALL SERMONS
        </button>

        <span className="cms-filter-label">Filter by:</span>

        <div className="cms-filter-group">
          {['SERIES', 'TOPIC', 'SCRIPTURE', 'PREACHER', 'CATEGORY'].map((key) => (
            <button
              key={key}
              type="button"
              className={`cms-filter-tab ${filterKey === key ? 'is-active' : ''}`}
              onClick={() => {
                setFilterKey(key);
                setFilterValue('');
              }}
            >
              {key}
            </button>
          ))}
        </div>

        {filterKey !== 'ALL' && filterOptions.length > 0 && (
          <select
            className="cms-filter-select"
            value={filterValue}
            onChange={(e) => setFilterValue(e.target.value)}
          >
            <option value="">All {filterKey.toLowerCase()}</option>
            {filterOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        )}
      </div>
      )}

      {error ? (
        <p role="alert">{error}</p>
      ) : filteredRows.length === 0 ? (
        <p className="cms-sermons-empty">{data.emptyMessage || 'No sermons published.'}</p>
      ) : (
        <div className="cms-sermons-list">
          {filteredRows.map((r) => {
            const rawDate = r.publishedDate || r.publishedAt || r.createdAt;
            const dateStr = rawDate
              ? new Date(rawDate).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : '';

            const isInline = String(r._id).startsWith('inline-post-');
            const rowContent = (
              <>
                {r.imageUrl && (
                  <div className="cms-sermon-thumb">
                    <Picture url={r.imageUrl} alt={r.title} />
                  </div>
                )}

                <div className="cms-sermon-info">
                  <h3 className="cms-sermon-title">{r.title}</h3>
                  <p className="cms-sermon-meta">
                    {[
                      dateStr,
                      r.speakerOrAuthor && `Preacher: ${r.speakerOrAuthor}`,
                      r.scripture && `Scripture: ${r.scripture}`,
                      r.series && `Series: ${r.series}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              </>
            );

            return isInline ? (
              <Link
                to={`/posts/${r._id}`}
                state={{ post: r }}
                className="cms-sermon-row"
                key={r._id}
              >
                {rowContent}
              </Link>
            ) : (
              <Link to={`/posts/${r._id}`} className="cms-sermon-row" key={r._id}>
                {rowContent}
              </Link>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {total > data.limit && (
        <div className="cms-sermons-pagination">
          <button
            type="button"
            disabled={page === 1}
            onClick={() => setPage((x) => x - 1)}
          >
            PREV
          </button>
          {Array.from({ length: Math.ceil(total / data.limit) }, (_, i) => i + 1).map((num) => (
            <button
              key={num}
              type="button"
              className={page === num ? 'is-active' : ''}
              onClick={() => setPage(num)}
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            disabled={page * data.limit >= total}
            onClick={() => setPage((x) => x + 1)}
          >
            NEXT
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

   case 'TEXT': {
      const blocks = String(d.body || '')
        .split(/\n{2,}/)
        .map((b) => b.trim())
        .filter(Boolean);

      return (
        <section className={`container cms-public-section ${alignClass}`}>
          {d.heading && <h2 className="cms-text-heading">{d.heading}</h2>}
          <div className="cms-prose">
            {blocks.map((block, i) => {
              const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
              const isBulletList = lines.every((l) => /^[-*•]\s+/.test(l));

              if (isBulletList) {
                return (
                  <ul className="cms-prose-list" key={i}>
                    {lines.map((l, j) => (
                      <li key={j}>
                        <RichText text={l.replace(/^[-*•]\s+/, '')} />
                      </li>
                    ))}
                  </ul>
                );
              }

              return (
                <p key={i}>
                  <RichText text={block} />
                </p>
              );
            })}
          </div>
          <Buttons items={d.buttons} />
        </section>
      );
    } case 'TEXT':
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

    case 'TEAM':
      return (
        <section className="container cms-public-section cms-team-section">
          {d.heading && <h2 className="cms-team-heading">{d.heading}</h2>}
          <div className={`cms-team-grid cms-public-cards--cols-${d.columns || 3}`}>
            {d.items?.map((c, i) => {
              const targetUrl =
                c.url || (c.fullBio || c.body ? `/team/${toSlug(c.title)}` : '');

              return (
                <article className="cms-team-card" key={i}>
                  <div className="cms-team-avatar-wrap">
                    <Picture
                      url={c.imageUrl}
                      alt={c.imageAlt || c.title}
                      className="cms-team-avatar"
                    />
                  </div>
                  <h3 className="cms-team-name">{c.title}</h3>
                  {c.role && <p className="cms-team-role">{c.role}</p>}
                  {targetUrl && (
                    <SafeLink className="btn cms-team-btn" url={targetUrl}>
                      {c.buttonLabel || 'Read More'}
                    </SafeLink>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      );

    case 'MINISTRIES':
      return (
        <section className="container cms-public-section">
          {d.heading && <h2>{d.heading}</h2>}
          <div className={`cms-public-cards cms-public-cards--cols-${d.columns || 3}`}>
            {d.items?.map((m, i) => (
              <article className="card" key={i}>
                <Picture url={m.imageUrl} alt={m.imageAlt || m.title} />
                <h3>{m.title}</h3>
                {m.leader && (
                  <p className="cms-card-meta">
                    <strong>Leader:</strong> {m.leader}
                  </p>
                )}
                {m.schedule && (
                  <p className="cms-card-meta">
                    <strong>When:</strong> {m.schedule}
                  </p>
                )}
                <p className="cms-prose">{m.body}</p>
                {m.url && (
                  <SafeLink className="btn btn-primary" url={m.url}>
                    {m.buttonLabel || 'Learn More'}
                  </SafeLink>
                )}
              </article>
            ))}
          </div>
        </section>
      );

   case 'LINKS':
      return (
        <section className="container cms-public-section cms-links-section">
          {d.heading && <h2 className="cms-links-heading">{d.heading}</h2>}
          {d.body && <p className="cms-prose">{d.body}</p>}
          <div className="cms-links-row">
            {d.items?.map((l, i) => (
              <div className="cms-link-item" key={i}>
                <SafeLink url={l.url} className="cms-link-action">
                  {l.label}
                </SafeLink>
                {l.description && (
                  <p className="cms-link-desc">{l.description}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      );

    case 'TWO_COLUMN':
      return (
        <section className="container cms-public-section cms-two-col">
          {d.heading && <h2 className="cms-two-col-heading">{d.heading}</h2>}
          <div className="cms-two-col-grid">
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

    case 'HIRING':
      return (
        <section className="cms-hiring-page">
          <div className="container cms-hiring-intro-grid">
            <div className="cms-hiring-intro-text">
              {d.introHeading && (
                <h2 className="cms-hiring-intro-heading">{d.introHeading}</h2>
              )}
              {d.introBody && (
                <div className="cms-prose">
                  <RichText text={d.introBody} />
                </div>
              )}
              {d.jobButtons?.length > 0 && (
                <div className="cms-hiring-buttons">
                  {d.jobButtons.map((btn, idx) => (
                    <SafeLink
                      key={idx}
                      url={btn.url}
                      className="btn cms-hiring-job-btn"
                    >
                      {btn.label}
                    </SafeLink>
                  ))}
                </div>
              )}
            </div>

            {d.introImageUrl && (
              <div className="cms-hiring-intro-media">
                <Picture
                  url={d.introImageUrl}
                  alt={d.introImageAlt || d.introHeading}
                  className="cms-hiring-intro-img"
                />
              </div>
            )}
          </div>

          {(d.benefitsHeading || d.benefitGroups?.length > 0) && (
            <div className="cms-hiring-band">
              <div className="container cms-hiring-inner">
                {d.benefitsHeading && (
                  <h2 className="cms-hiring-center-heading">{d.benefitsHeading}</h2>
                )}
                {(d.benefitGroups || []).map((group, gIdx) => (
                  <div className="cms-hiring-benefit-group" key={gIdx}>
                    {group.groupTitle && (
                      <h3 className="cms-hiring-group-title">{group.groupTitle}</h3>
                    )}
                    {group.items?.length > 0 && (
                      <ul className="cms-two-col-list cms-hiring-bullets">
                        {group.items.map((item, iIdx) => (
                          <li key={iIdx}>
                            <RichText text={item.text} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {(d.compensationHeading || d.compensationBody) && (
            <div className="cms-hiring-band">
              <div className="container cms-hiring-inner">
                {d.compensationHeading && (
                  <h2 className="cms-hiring-center-heading">{d.compensationHeading}</h2>
                )}
                {d.compensationBody && (
                  <div className="cms-prose cms-hiring-compensation-text">
                    <RichText text={d.compensationBody} />
                  </div>
                )}
              </div>
            </div>
          )}

          {d.contactNote && (
            <div className="cms-hiring-band">
              <div className="container cms-hiring-inner cms-hiring-contact">
                <div className="cms-prose">
                  <RichText text={d.contactNote} />
                </div>
              </div>
            </div>
          )}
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

      case 'VIDEO': {
      const embedUrl = getEmbedUrl(d.videoUrl);
      const isDirectVideo =
        d.videoUrl && /^(\/[^/]|https:\/\/)/i.test(d.videoUrl) && !embedUrl;

      return (
        <section className={`container cms-public-section cms-video-section ${alignClass}`}>
          {d.heading && <h2 className="cms-video-heading">{d.heading}</h2>}

          {embedUrl ? (
            <div className="cms-video-frame-wrap">
              <iframe
                src={embedUrl}
                title={d.heading || 'Video'}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="cms-video-iframe"
              />
            </div>
          ) : isDirectVideo ? (
            <div className="cms-video-player-wrap">
              <video
                src={d.videoUrl}
                poster={d.posterUrl || undefined}
                controls
                autoPlay={Boolean(d.autoplay)}
                muted={Boolean(d.autoplay)}
                loop={Boolean(d.loop)}
                playsInline
                className="cms-video-player"
              />
            </div>
          ) : null}

          {d.caption && <p className="cms-video-caption">{d.caption}</p>}
        </section>
      );
    }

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
      return <Feed data={d} type={s.type} isHome={isHome} />;

    case 'BLOGS':
      return <Feed data={{ ...d, category: 'BLOG' }} type="POSTS" isHome={false} />;

    case 'NEWSLETTERS':
      return <Feed data={{ ...d, category: 'NEWSLETTER' }} type="POSTS" isHome={false} />;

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