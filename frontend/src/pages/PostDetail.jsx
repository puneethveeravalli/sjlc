import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import axios from 'axios';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';

export default function PostDetail() {
  const { id } = useParams();
  const location = useLocation();
  const statePost = location.state?.post || null;

  const [post, setPost] = useState(statePost);
  const [seriesPosts, setSeriesPosts] = useState([]);
  const [loading, setLoading] = useState(!statePost);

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

    // 1. Inline sermon passed via React Router state (instant load)
    if (statePost && String(statePost._id) === String(id)) {
      setPost(statePost);
      setLoading(false);
      loadSeries(statePost);
      return () => {
        live = false;
      };
    }

    setLoading(true);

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
            loadSeries(current);
          } else {
            setPost(null);
          }
        })
        .catch(() => {
          if (live) setPost(null);
        })
        .finally(() => {
          if (live) setLoading(false);
        });
    } else {
      // 3. Regular MongoDB post
      axios
        .get(`/api/public/posts/${id}`)
        .then((res) => {
          if (!live) return;
          setPost(res.data);
          loadSeries(res.data);
        })
        .catch(() => {
          if (live) setPost(null);
        })
        .finally(() => {
          if (live) setLoading(false);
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

  return (
    <>
      <SiteHeader />
      <main className="cms-sermon-detail-page">
        {loading ? (
          <p className="container cms-public-section">Loading…</p>
        ) : !post ? (
          <section className="container cms-public-section">
            <h1>Sermon not found</h1>
            <Link to="/page/sermons" className="btn btn-primary">
              Back to Sermons
            </Link>
          </section>
        ) : (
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
            </article>

            {/* Other Sermons in This Series */}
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
        )}
      </main>
      <SiteFooter />
    </>
  );
}