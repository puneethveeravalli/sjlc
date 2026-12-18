import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';

export default function EventDetailPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    axios
      .get(`/api/public/events/${id}`)
      .then((res) => setEvent(res.data))
      .catch(() => setError('Event not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div>
      <SiteHeader />

      {/* HERO BANNER */}
      <section className="events-hero" style={{ height: '240px' }}>
        <div
          className="events-hero-bg"
          style={
            event?.imageUrl
              ? {
                  backgroundImage: `linear-gradient(135deg, rgba(122, 24, 24, 0.84), rgba(20, 20, 20, 0.72)), url(${event.imageUrl})`,
                }
              : undefined
          }
        />
        <div className="events-hero-content">
          <h1>{event ? event.title : 'Event Details'}</h1>
        </div>
      </section>

      <main className="detail-container">
        {loading && <p style={{ textAlign: 'center' }}>Loading event...</p>}
        {!loading && error && (
          <div className="card" style={{ textAlign: 'center' }}>
            <h2>{error}</h2>
            <Link to="/events" className="btn btn-primary" style={{ marginTop: '14px' }}>
              Back to Church Events
            </Link>
          </div>
        )}

        {!loading && event && (
          <>
            <h2 className="detail-title">{event.title}</h2>

            <div className="detail-meta-bar">
              <span>
                📅{' '}
                {new Date(event.eventDate).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
              <span>
                🕒 {event.startTime || '4:00pm'} – {event.endTime || '5:00pm'}
              </span>
              <span>
                📍 {event.location || "St. John's Lutheran Church"}
                <a
                  href={
                    event.mapUrl ||
                    'https://maps.google.com/?q=5952+Franconia+Road+Alexandria+VA+22310'
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="detail-map-link"
                >
                  View Map
                </a>
              </span>
            </div>

            <div className="detail-body-grid">
              <img
                src={event.imageUrl || '/images/advent_christmas-2026.png'}
                alt={event.title}
                className="detail-thumb"
              />

              <div>
                {event.subtitle && (
                  <h3 style={{ marginBottom: '14px', fontSize: '1.15rem' }}>
                    {event.subtitle}
                  </h3>
                )}
                <div className="detail-prose">{event.description}</div>

                <div style={{ marginTop: '32px' }}>
                  <Link to="/events" className="btn btn-outline">
                    ← Back to All Church Events
                  </Link>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}