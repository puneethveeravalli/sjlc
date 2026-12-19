import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';

function toSlug(text = '') {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export default function TeamMemberDetail() {
  const { slug } = useParams();
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    setLoading(true);

    axios
      .get('/api/public/page/our-team')
      .then((res) => {
        if (!live) return;
        const sections = res.data?.sections || [];
        let found = null;

        for (const sec of sections) {
          if ((sec.type === 'TEAM' || sec.type === 'CARDS') && Array.isArray(sec.data?.items)) {
            const match = sec.data.items.find((item) => toSlug(item.title) === slug);
            if (match) {
              found = match;
              break;
            }
          }
        }
        setMember(found);
      })
      .catch(() => {
        if (live) setMember(null);
      })
      .finally(() => {
        if (live) setLoading(false);
      });

    return () => {
      live = false;
    };
  }, [slug]);

  const hasCustomHero = Boolean(member?.heroImageUrl && member.heroImageUrl.trim() !== '');
  const heroSrc = hasCustomHero ? member.heroImageUrl : member?.imageUrl || '';

  return (
    <>
      <SiteHeader />
      <main className="cms-team-detail-page">
        {loading ? (
          <p className="container cms-public-section">Loading profile…</p>
        ) : !member ? (
          <section className="container cms-public-section">
            <h1>Team member not found</h1>
            <Link to="/page/our-team" className="btn btn-primary">
              Back to Our Team
            </Link>
          </section>
        ) : (
          <>
            {/* Hero Section: Uses custom heroImageUrl if uploaded, otherwise falls back to member's photo */}
            {heroSrc && (
              <section className="cms-public-hero cms-team-detail-hero">
                <img
                  src={heroSrc}
                  alt={member.imageAlt || member.title}
                  className="cms-hero-image"
                />
                <div className="cms-hero-content">
                  <h1>{member.title}</h1>
                  {member.role && <p>{member.role}</p>}
                </div>
              </section>
            )}

            <section className="container cms-team-detail">
              <Link to="/page/our-team" className="cms-team-back">
                ← Back to Our Team
              </Link>

              <article className="cms-team-detail-card">
                <div className={hasCustomHero && member.imageUrl ? 'cms-team-detail-grid' : ''}>
                  {/* Show circular profile photo beside bio only when a separate hero image is used */}
                  {hasCustomHero && member.imageUrl && (
                    <img
                      src={member.imageUrl}
                      alt={member.imageAlt || member.title}
                      className="cms-team-detail-img"
                    />
                  )}

                  <div>
                    {!heroSrc && <h1 className="cms-team-detail-name">{member.title}</h1>}
                    {!heroSrc && member.role && (
                      <p className="cms-team-detail-role">{member.role}</p>
                    )}
                    {member.email && (
                      <p className="cms-team-detail-email">
                        <a href={`mailto:${member.email}`}>{member.email}</a>
                      </p>
                    )}
                    <div className="cms-prose">
                      {member.fullBio || member.body}
                    </div>
                  </div>
                </div>
              </article>
            </section>
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}