import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function normalizeDateKey(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function splitTimeParts(timeStr) {
  if (!timeStr) return { num: 'TBD', period: '' };
  const match = String(timeStr).trim().match(/^(.+?)\s*(am|pm|AM|PM)$/);
  if (match) return { num: match[1].trim(), period: match[2].toUpperCase() };
  return { num: timeStr, period: '' };
}

function formatBadgeDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return { month: '', day: '' };
  const month = d.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  const day = d.getDate();
  return { month, day };
}

function formatFullDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function EventCalendar({ data = {} }) {
  const [apiEvents, setApiEvents] = useState([]);
  const [search, setSearch] = useState('');
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedKey, setSelectedKey] = useState(null);
  const [activeEvent, setActiveEvent] = useState(null);

  useEffect(() => {
    let live = true;
    axios
      .get('/api/public/events', { params: { dept: 'church' } })
      .then((res) => {
        if (live) setApiEvents(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (live) setApiEvents([]);
      });
    return () => {
      live = false;
    };
  }, []);

  // Merge backend Event records + inline Admin Calendar events
  const allEvents = useMemo(() => {
    const inline = (data.events || []).map((ev, idx) => ({
      ...ev,
      _id: `inline-${idx}`,
      isInline: true,
    }));
    return [...apiEvents, ...inline].sort(
      (a, b) => new Date(a.eventDate) - new Date(b.eventDate)
    );
  }, [apiEvents, data.events]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allEvents;
    return allEvents.filter(
      (ev) =>
        ev.title?.toLowerCase().includes(q) ||
        ev.description?.toLowerCase().includes(q) ||
        ev.location?.toLowerCase().includes(q)
    );
  }, [allEvents, search]);

  const eventDateKeys = useMemo(() => {
    const set = new Set();
    filteredEvents.forEach((ev) => {
      const k = normalizeDateKey(ev.eventDate);
      if (k) set.add(k);
    });
    return set;
  }, [filteredEvents]);

  // Group events by date for the right-side agenda panel
  const groupedAgenda = useMemo(() => {
    const source = selectedKey
      ? filteredEvents.filter((ev) => normalizeDateKey(ev.eventDate) === selectedKey)
      : filteredEvents;

    const groups = new Map();
    source.forEach((ev) => {
      const key = normalizeDateKey(ev.eventDate) || 'unknown';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(ev);
    });

    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredEvents, selectedKey]);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDayIdx = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const cells = [];
  for (let i = firstDayIdx - 1; i >= 0; i--) {
    cells.push({ day: prevMonthDays - i, inMonth: false, key: '' });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, inMonth: true, key });
  }
  while (cells.length % 7 !== 0) {
    cells.push({
      day: cells.length - (firstDayIdx + daysInMonth) + 1,
      inMonth: false,
      key: '',
    });
  }

  const todayKey = normalizeDateKey(new Date());
  const monthLabel = currentMonth
    .toLocaleString('en-US', { month: 'short', year: 'numeric' })
    .toUpperCase();

  const formatDateHeading = (key) => {
    if (key === 'unknown') return 'Upcoming';
    const d = new Date(`${key}T12:00:00`);
    const label = d.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
    return key === todayKey ? `(Today) ${label}` : label;
  };

  return (
    <section className="container cms-public-section" style={{ padding: '24px 20px' }}>
      <div
        className="calendar-shell"
        style={{ border: '1px solid #e5e7eb', borderRadius: '6px', overflow: 'hidden' }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '20px 24px',
            background: '#fff',
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.85rem', margin: 0 }}>{data.heading || 'Events'}</h2>
            <span style={{ fontSize: '0.88rem', color: '#6b7280' }}>
              {filteredEvents.length} Results
            </span>
          </div>
          <input
            type="text"
            placeholder={data.searchPlaceholder || 'Search events...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              padding: '8px 12px',
              border: '1px solid #d1d5db',
              borderRadius: '4px',
              width: '240px',
            }}
          />
        </div>

        {/* Blue Toolbar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: '#0062e6',
            color: '#fff',
            padding: '10px 20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                setSelectedKey(null);
              }}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#fff',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {data.todayLabel || 'TODAY'}
            </button>
            <button
              type="button"
              onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#fff',
                cursor: 'pointer',
                fontSize: '1rem',
              }}
            >
              &lt;
            </button>
            <strong>{monthLabel}</strong>
            <button
              type="button"
              onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#fff',
                cursor: 'pointer',
                fontSize: '1rem',
              }}
            >
              &gt;
            </button>
          </div>
          <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>
            {data.viewLabel || 'Monthly view'}
          </span>
        </div>

        {/* Body: Left Calendar Grid + Right Compact Events List */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            background: '#f9fafb',
          }}
        >
          {/* Left: Calendar */}
          <div style={{ borderRight: '1px solid #e5e7eb', background: '#fff' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
                background: '#f1f5f9',
                borderBottom: '1px solid #e5e7eb',
              }}
            >
              {WEEKDAYS.map((w) => (
                <div
                  key={w}
                  style={{
                    textAlign: 'center',
                    padding: '10px 4px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                  }}
                >
                  {w}
                </div>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
              {cells.map((cell, idx) => {
                const isToday = cell.inMonth && cell.key === todayKey;
                const isSelected = cell.inMonth && cell.key === selectedKey;
                const hasEvents = cell.inMonth && eventDateKeys.has(cell.key);
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={!cell.inMonth}
                    onClick={() =>
                      setSelectedKey((prev) => (prev === cell.key ? null : cell.key))
                    }
                    style={{
                      minHeight: '64px',
                      border: '1px solid #f1f5f9',
                      background: isSelected ? '#e0ecff' : cell.inMonth ? '#fff' : '#f8fafc',
                      color: cell.inMonth ? '#111827' : '#9ca3af',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                      cursor: cell.inMonth ? 'pointer' : 'default',
                    }}
                  >
                    <span
                      style={{
                        width: '28px',
                        height: '28px',
                        lineHeight: '28px',
                        borderRadius: '50%',
                        background: isToday ? '#0062e6' : 'transparent',
                        color: isToday ? '#fff' : 'inherit',
                        fontWeight: isToday ? 700 : 500,
                      }}
                    >
                      {cell.day}
                    </span>
                    {hasEvents && (
                      <span
                        style={{
                          width: '6px',
                          height: '6px',
                          borderRadius: '50%',
                          background: '#6b7280',
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Compact Event Cards (No Images) */}
          <div style={{ padding: '20px', maxHeight: '520px', overflowY: 'auto' }}>
            {selectedKey && (
              <button
                type="button"
                onClick={() => setSelectedKey(null)}
                style={{
                  marginBottom: '12px',
                  fontSize: '0.82rem',
                  background: 'transparent',
                  border: 'none',
                  color: '#0062e6',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Show all dates
              </button>
            )}

            {groupedAgenda.length === 0 ? (
              <p style={{ color: '#6b7280' }}>
                {data.emptyMessage || 'No events for this date.'}
              </p>
            ) : (
              groupedAgenda.map(([key, items]) => (
                <div key={key} style={{ marginBottom: '22px' }}>
                  <h3
                    style={{
                      fontSize: '0.96rem',
                      fontWeight: 700,
                      marginBottom: '10px',
                      color: '#111827',
                    }}
                  >
                    {formatDateHeading(key)}
                  </h3>
                  {items.map((ev) => {
                    const t = splitTimeParts(ev.startTime);
                    return (
                      <button
                        key={ev._id}
                        type="button"
                        onClick={() => setActiveEvent(ev)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '14px',
                          background: '#fff',
                          border: '1px solid #e5e7eb',
                          borderRadius: '6px',
                          padding: '12px 14px',
                          marginBottom: '10px',
                          boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                          cursor: 'pointer',
                        }}
                      >
                        <div
                          style={{
                            minWidth: '64px',
                            background: '#eef4ff',
                            color: '#1e3a8a',
                            borderRadius: '4px',
                            padding: '8px 6px',
                            textAlign: 'center',
                            lineHeight: 1.2,
                          }}
                        >
                          <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>{t.num}</div>
                          {t.period && (
                            <div style={{ fontSize: '0.7rem', fontWeight: 600, marginTop: '2px' }}>
                              {t.period}
                            </div>
                          )}
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              fontWeight: 700,
                              fontSize: '1rem',
                              color: '#111827',
                              marginBottom: '2px',
                            }}
                          >
                            {ev.title}
                          </div>
                          <div
                            style={{
                              fontSize: '0.86rem',
                              color: '#4b5563',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {ev.description || 'No description available'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* EVENT DETAIL MODAL (Opens when clicking any event card) */}
      {activeEvent && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveEvent(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '520px',
              background: '#fff',
              borderRadius: '8px',
              overflow: 'hidden',
              boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            {/* Top Banner Image + Date Badge + Close Button */}
            <div style={{ position: 'relative', background: '#1e3a8a', minHeight: activeEvent.imageUrl ? '210px' : '72px' }}>
              {activeEvent.imageUrl && (
                <img
                  src={activeEvent.imageUrl}
                  alt={activeEvent.title}
                  style={{ width: '100%', height: '240px', objectFit: 'cover', display: 'block' }}
                />
              )}

              {/* Date Badge (Top Left) */}
              {(() => {
                const badge = formatBadgeDate(activeEvent.eventDate);
                return (
                  <div
                    style={{
                      position: 'absolute',
                      top: '12px',
                      left: '12px',
                      background: '#fff',
                      borderRadius: '4px',
                      padding: '4px 10px',
                      textAlign: 'center',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.18)',
                    }}
                  >
                    <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#4b5563' }}>
                      {badge.month}
                    </div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#111827', lineHeight: 1.1 }}>
                      {badge.day}
                    </div>
                  </div>
                );
              })()}

              {/* Close Button (Top Right) */}
              <button
                type="button"
                aria-label="Close"
                onClick={() => setActiveEvent(null)}
                style={{
                  position: 'absolute',
                  top: '12px',
                  right: '12px',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  border: 'none',
                  background: 'rgba(255,255,255,0.9)',
                  color: '#111827',
                  fontSize: '1.2rem',
                  lineHeight: 1,
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                ×
              </button>
            </div>

            {/* Modal Content */}
            <div style={{ padding: '22px 24px' }}>
              <h3 style={{ margin: '0 0 12px', fontSize: '1.3rem', color: '#111827' }}>
                {activeEvent.title}
              </h3>

              <p
                style={{
                  margin: '0 0 20px',
                  fontSize: '0.95rem',
                  lineHeight: 1.6,
                  color: '#374151',
                  whiteSpace: 'pre-line',
                }}
              >
                {activeEvent.description || 'No description available'}
              </p>

              {/* 2-Column Metadata Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '16px',
                  borderTop: '1px solid #e5e7eb',
                  paddingTop: '16px',
                  fontSize: '0.9rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#6b7280', marginBottom: '2px' }}>
                    DATE
                  </div>
                  <div style={{ color: '#111827' }}>{formatFullDate(activeEvent.eventDate)}</div>
                </div>

                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#6b7280', marginBottom: '2px' }}>
                    TIME
                  </div>
                  <div style={{ color: '#111827' }}>
                    {activeEvent.startTime || 'TBD'}
                    {activeEvent.endTime ? ` – ${activeEvent.endTime}` : ''}
                  </div>
                </div>

                {activeEvent.location && (
                  <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#6b7280', marginBottom: '2px' }}>
                      LOCATION
                    </div>
                    <div style={{ color: '#111827' }}>
                      {activeEvent.location}{' '}
                      {activeEvent.mapUrl && (
                        <a
                          href={activeEvent.mapUrl}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: '#0062e6', marginLeft: '4px', fontSize: '0.82rem' }}
                        >
                          View Map
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Action */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => setActiveEvent(null)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#0062e6',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}