import { useState, useEffect } from 'react';

export default function PageHero({
  title,
  subtitle,
  imageUrl,
  fallbackUrl = '/images/advent_christmas-2026.png',
  height = '300px',
}) {
  const [bgImage, setBgImage] = useState(imageUrl || fallbackUrl);

  useEffect(() => {
    setBgImage(imageUrl || fallbackUrl);
  }, [imageUrl, fallbackUrl]);

  return (
    <section className="events-hero" style={{ height }}>
      <img
        src={bgImage}
        alt=""
        style={{ display: 'none' }}
        onError={() => {
          if (bgImage !== fallbackUrl) setBgImage(fallbackUrl);
        }}
      />
      <div
        className="events-hero-bg"
        style={{
          backgroundImage: `linear-gradient(135deg, rgba(38, 54, 74, 0.78), rgba(122, 38, 58, 0.72)), url(${bgImage})`,
        }}
      />
      <div className="events-hero-content">
        <h1>{title}</h1>
        {subtitle && (
          <p style={{ color: '#f3f1ed', marginTop: '8px', fontSize: '1.05rem' }}>
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
}