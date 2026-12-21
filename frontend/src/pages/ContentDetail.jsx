import { useEffect, useState } from 'react';
import { useParams, useLocation, Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import { SafeLink } from '../cms/SectionRenderer';

export function PostDetail() {
  const { id } = useParams();
  const location = useLocation();
  const statePost = location.state?.post || null;

  const [post, setPost] = useState(statePost);
  const [seriesPosts, setSeriesPosts] = useState([]);
  const [msg, setMsg] = useState(statePost ? '' : 'Loading...');

  useEffect(() => {
    let live = true;
    const isInline = String(id).startsWith('inline-post-');

    const loadSeries = (current) => {
      if (!current?.series) {
        if (live) setSeriesPosts([]);
        return;
      }

      Promise.all([
        axios
          .get('/api/public/posts', { params: { category: 'SERMON', limit: 20 } })
          .catch(() => ({ data: [] })),
        axios.get('/api/public/page/sermons').catch(() => ({ data: null })),
      ]).then(([allRes, pageRes]) => {
        if (!live) return;
        const apiPosts = Array.isArray(allRes.data) ? allRes.data : [];
        const postsSection = pageRes.data?.sections?.find((s) => s.type === 'POSTS');
        const inlinePosts = (Array.isArray(postsSection?.data?.items) ? postsSection.data.items : [])
          .filter((item) => item && item.title)
          .map((item, idx) => ({
            ...item,
            _id: item._id || `inline-post-${idx}`,
            category: item.category || 'SERMON',
          }));

        const merged = [...apiPosts, ...inlinePosts];
        setSeriesPosts(
          merged.filter(
            (item) => item.series === current.series && String(item._id) !== String(current._id)
          )
        );
      });
    };

    // 1. Inline sermon/blog passed via React Router state (instant load)
    if (statePost && String(statePost._id) === String(id)) {
      setPost(statePost);
      setMsg('');
      loadSeries(statePost);
      return () => {
        live = false;
      };
    }

    setPost(null);
    setMsg('Loading...');

    // 2. Fallback if user refreshed /posts/inline-post-X directly
    if (isInline) {
      const idx = Number(String(id).replace('inline-post-', ''));
      axios
        .get('/api/public/page/sermons')
        .then((pageRes) => {
          if (!live) return;
          const postsSection = pageRes.data?.sections?.find((s) => s.type === 'POSTS');
          const items = (Array.isArray(postsSection?.data?.items) ? postsSection.data.items : [])
            .filter((item) => item && item.title);
          const foundItem = items[idx];
          if (foundItem) {
            const current = {
              ...foundItem,
              _id: `inline-post-${idx}`,
              category: foundItem.category || 'SERMON',
            };
            setPost(current);
            setMsg('');
            loadSeries(current);
          } else {
            setPost(null);
            setMsg('Content unavailable.');
          }
        })
        .catch(() => {
          if (live) {
            setPost(null);
            setMsg('Content unavailable.');
          }
        });
    } else {
      // 3. Regular MongoDB post
      axios
        .get('/api/public/posts/' + id)
        .then((r) => {
          if (!live) return;
          setPost(r.data);
          setMsg('');
          loadSeries(r.data);
        })
        .catch(() => {
          if (live) {
            setPost(null);
            setMsg('Content unavailable.');
          }
        });
    }

    return () => {
      live = false;
    };
  }, [id, statePost]);

  const rawDate = post ? post.publishedDate || post.publishedAt || post.createdAt : null;
  const dateObj = rawDate ? new Date(rawDate) : null;
  const validDate = dateObj && !Number.isNaN(dateObj.getTime()) ? dateObj : null;

  const dateUpper = validDate
    ? validDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()
    : '';
  const dateShort = validDate
    ? validDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : '';

  // Clean centered serif layout for BLOG and NEWSLETTER posts
  const isBlogOrNewsletter =
    post && ['BLOG', 'NEWSLETTER'].includes((post.category || '').toUpperCase());

  if (isBlogOrNewsletter) {
    return (
      <>
        <SiteHeader />
        <main className="cms-blog-detail-page">
          <article className="container cms-blog-detail">
            <header className="cms-blog-detail-header">
              <h1 className="cms-blog-detail-title">{post.title}</h1>
              <div className="cms-blog-detail-meta">
                {dateShort && <span>{dateShort}</span>}
                {dateShort && (post.speakerOrAuthor || post.topic || post.category) && (
                  <span className="cms-blog-meta-sep">|</span>
                )}
                {post.speakerOrAuthor && <span>by {post.speakerOrAuthor}</span>}
                {post.speakerOrAuthor && (post.topic || post.category) && (
                  <span className="cms-blog-meta-sep">|</span>
                )}
                <span className="cms-blog-meta-cat">
                  {post.topic || (post.category === 'NEWSLETTER' ? 'Newsletter' : 'Blog')}
                </span>
              </div>
            </header>

            <hr className="cms-blog-detail-divider" />

            <div className="cms-blog-detail-body">{post.body}</div>

            {post.mediaUrl && (
              <div style={{ marginTop: '28px' }}>
                <SafeLink url={post.mediaUrl} className="btn btn-primary">
                  Open resource
                </SafeLink>
              </div>
            )}
          </article>
        </main>
        <SiteFooter />
      </>
    );
  }

  // Default layout for SERMON posts
  return (
    <>
      <SiteHeader />
      <main className="cms-sermon-detail-page">
        {post ? (
          <>
            {post.imageUrl && (
              <div className="cms-sermon-detail-banner">
                <img src={post.imageUrl} alt={post.title} />
              </div>
            )}

            <article className="container cms-sermon-detail">
              <header className="cms-sermon-detail-header">
                {dateUpper && <div className="cms-sermon-detail-date">{dateUpper}</div>}
                <h1 className="cms-sermon-detail-title">{post.title}</h1>
                <p className="cms-sermon-detail-meta">
                  {[
                    post.speakerOrAuthor && `Preacher: ${post.speakerOrAuthor}`,
                    post.series && `Series: ${post.series}`,
                    post.scripture && `Scripture: ${post.scripture}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </header>

              <hr className="cms-sermon-divider" />

              {(post.subtitle || dateShort || post.scripture) && (
                <div className="cms-sermon-liturgy">
                  {post.subtitle && <strong>{post.subtitle}</strong>}
                  {dateShort && <div>{dateShort}</div>}
                  {post.scripture && <div className="cms-sermon-scripture">{post.scripture}</div>}
                  <div className="cms-sermon-quote">“{post.title}”</div>
                </div>
              )}

              <div className="cms-prose cms-sermon-body">{post.body}</div>

              {post.mediaUrl && (
                <div style={{ marginTop: '20px' }}>
                  <SafeLink url={post.mediaUrl} className="btn btn-primary">
                    Open resource
                  </SafeLink>
                </div>
              )}
            </article>

            {seriesPosts.length > 0 && (
              <section className="cms-sermon-series-band">
                <div className="container cms-sermon-series-inner">
                  <h2 className="cms-sermon-series-heading">OTHER SERMONS IN THIS SERIES</h2>
                  <div className="cms-sermon-series-card">
                    {seriesPosts.map((item) => {
                      const dRaw = item.publishedDate || item.publishedAt || item.createdAt;
                      const d = dRaw ? new Date(dRaw) : null;
                      const hasD = d && !Number.isNaN(d.getTime());
                      const monDay = hasD
                        ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                        : '';
                      const yr = hasD ? d.getFullYear() : '';
                      const isInlineItem = String(item._id).startsWith('inline-post-');

                      return (
                        <Link
                          to={`/posts/${item._id}`}
                          state={isInlineItem ? { post: item } : undefined}
                          className="cms-sermon-series-row"
                          key={item._id}
                        >
                          <div className="cms-sermon-series-date">
                            <strong>{monDay}</strong>
                            <span>{yr}</span>
                          </div>
                          <div>
                            <div className="cms-sermon-series-title">{item.title}</div>
                            <div className="cms-sermon-meta">
                              {[
                                item.speakerOrAuthor && `Preacher: ${item.speakerOrAuthor}`,
                                item.scripture && `Scripture: ${item.scripture}`,
                                item.series && `Series: ${item.series}`,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}
          </>
        ) : (
          <div className="container cms-public-section">
            <p>{msg}</p>
            <Link to="/page/sermons" className="btn btn-primary">
              Back to Sermons
            </Link>
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}

export function SearchPage() {
  const [q] = useSearchParams();
  const term = q.get('q') || '';
  const [results, setResults] = useState(null);

  useEffect(() => {
    setResults(null);
    axios
      .get('/api/public/search', { params: { q: term } })
      .then((r) => setResults(r.data))
      .catch(() => setResults({ pages: [], posts: [], events: [] }));
  }, [term]);

  return (
    <>
      <SiteHeader />
      <main className="container cms-public-section">
        <h1>Search results: {term}</h1>
        {!results ? (
          <p>Loading…</p>
        ) : (
          Object.entries(results).map(([type, items]) => (
            <section key={type}>
              <h2>{type}</h2>
              {items.map((r) => (
                <div className="card" key={r._id}>
                  <Link
                    to={type === 'pages' ? '/page/' + (r.slug || r.sectionKey) : '/' + type + '/' + r._id}
                  >
                    {r.title}
                  </Link>
                </div>
              ))}
            </section>
          ))
        )}
      </main>
      <SiteFooter />
    </>
  );
}