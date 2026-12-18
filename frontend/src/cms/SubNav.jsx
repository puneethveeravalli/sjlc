import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

export default function SubNav({ sectionGroup, activeSlug }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!sectionGroup || sectionGroup === 'HOME') return;
    let live = true;

    axios
      .get('/api/public/navigation')
      .then((res) => {
        if (!live) return;
        const rows = Array.isArray(res.data) ? res.data : [];
        const groupItems = rows
          .filter((p) => p.sectionGroup === sectionGroup)
          .sort((a, b) => (a.menuOrder || 0) - (b.menuOrder || 0));
        setItems(groupItems);
      })
      .catch(() => {
        if (live) setItems([]);
      });

    return () => {
      live = false;
    };
  }, [sectionGroup]);

  if (!sectionGroup || sectionGroup === 'HOME' || items.length === 0) return null;

  return (
    <nav className="cms-subnav" aria-label="Section navigation">
      <div className="container cms-subnav-inner">
        {items.map((item) => {
          const isActive = item.slug === activeSlug;
          const label = item.menuLabel || item.title;
          const url = item.externalUrl || `/page/${item.slug}`;
          const isExternal = /^https:\/\//i.test(url);

          return isExternal ? (
            <a
              key={item.slug}
              href={url}
              target="_blank"
              rel="noreferrer"
              className={`cms-subnav-link ${isActive ? 'is-active' : ''}`}
            >
              {label}
            </a>
          ) : (
            <Link
              key={item.slug}
              to={url}
              className={`cms-subnav-link ${isActive ? 'is-active' : ''}`}
            >
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}