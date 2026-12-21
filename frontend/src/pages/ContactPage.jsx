import { useState } from 'react';
import axios from 'axios';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import { useSite } from '../cms/useSite';

const TOPICS = [
  'General Inquiry',
  'Plan a Visit & Worship Times',
  'Prayer Request',
  'Preschool / ECEC Admissions',
  'Baptism, Wedding & Pastoral Care',
  'Volunteering & Community',
  'Other',
];

export default function ContactPage() {
  const site = useSite();

  const contactHeading = site?.contactHeading || 'Visit or Reach Out';
  const contactSubtitle =
    site?.contactSubtitle ||
    'Stop by for worship, give our office a call during the week, or send us a note using the form.';
  const contactAddress =
    site?.contactAddress || '5952 Franconia Road\nAlexandria, VA 22310';
  const contactPhone = site?.contactPhone || '(703) 971-2210';
  const contactEmail = site?.contactEmail || 'office@sjlc.com';
  const contactOfficeHours =
    site?.contactOfficeHours || 'Monday – Friday\n9:00 AM – 4:00 PM';
  const contactNote =
    site?.contactNote ||
    'Looking for a specific ministry or pastoral visit? Select the topic in the form and your message will go straight to the right team.';

  const phoneHref = `tel:${contactPhone.replace(/[^\d+]/g, '')}`;

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    topic: '',
    message: '',
  });
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setStatus({ type: '', text: '' });

    try {
      await axios.post('/api/public/forms/GENERAL', {
        applicantName: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        departmentCode: 'church',
        details: {
          topic: form.topic.trim(),
          message: form.message.trim(),
        },
      });
      setStatus({
        type: 'success',
        text: 'Thank you for reaching out! Our church office has received your message and will respond shortly.',
      });
      setForm({ name: '', email: '', phone: '', topic: '', message: '' });
    } catch (err) {
      setStatus({
        type: 'error',
        text:
          err.response?.data?.message ||
          'We could not send your message right now. Please try again or call us directly.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SiteHeader />

      <main className="contact-page">
        {/* Top Hero Strip */}
        <section className="contact-hero">
          <div className="container contact-hero-inner">
            <span className="contact-eyebrow contact-anim-1">
              St. John&apos;s Lutheran Church
            </span>
            <h1 className="contact-title contact-anim-2">We&apos;d Love to Hear From You</h1>
            <p className="contact-subtitle contact-anim-3">
              Whether you&apos;re planning your first visit, have a question about our
              ministries or preschool, or simply need someone to pray with you—our
              doors and hearts are open.
            </p>
          </div>
        </section>

        {/* Main Split Card */}
        <section className="container contact-split-wrap">
          <div className="contact-split-card contact-anim-4">
            {/* Left Visual & Info Panel */}
            <aside className="contact-info-panel">
              <div className="contact-info-bg" aria-hidden="true" />
              <div className="contact-info-overlay" aria-hidden="true" />

              <div className="contact-info-content">
                <h2 className="contact-info-heading">{contactHeading}</h2>
                <p className="contact-info-lead" style={{ whiteSpace: 'pre-line' }}>
                  {contactSubtitle}
                </p>

                <ul className="contact-info-list">
                  <li>
                    <span className="contact-info-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                    </span>
                    <div>
                      <strong>Address</strong>
                      <p style={{ whiteSpace: 'pre-line' }}>{contactAddress}</p>
                    </div>
                  </li>

                  <li>
                    <span className="contact-info-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
                      </svg>
                    </span>
                    <div>
                      <strong>Phone</strong>
                      <p><a href={phoneHref}>{contactPhone}</a></p>
                    </div>
                  </li>

                  <li>
                    <span className="contact-info-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
                        <path d="M3 7l9 6 9-6" />
                      </svg>
                    </span>
                    <div>
                      <strong>Email</strong>
                      <p><a href={`mailto:${contactEmail}`}>{contactEmail}</a></p>
                    </div>
                  </li>

                  <li>
                    <span className="contact-info-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="9" />
                        <polyline points="12 7 12 12 15.5 14" />
                      </svg>
                    </span>
                    <div>
                      <strong>Office Hours</strong>
                      <p style={{ whiteSpace: 'pre-line' }}>{contactOfficeHours}</p>
                    </div>
                  </li>
                </ul>

                <div className="contact-info-divider" />

                <p className="contact-info-note" style={{ whiteSpace: 'pre-line' }}>
                  {contactNote}
                </p>
              </div>
            </aside>

            {/* Right Form Panel */}
            <div className="contact-form-panel">
              {status.type === 'success' ? (
                <div className="contact-success-box" role="status">
                  <div className="contact-success-check" aria-hidden="true">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <h3>Message Sent</h3>
                  <p>{status.text}</p>
                  <button
                    type="button"
                    className="btn-contact-outline"
                    onClick={() => setStatus({ type: '', text: '' })}
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="contact-form" noValidate>
                  <div className="contact-form-header">
                    <h2>Send Us a Message</h2>
                    <p>Fields marked with <span className="req">*</span> are required.</p>
                  </div>

                  {status.type === 'error' && (
                    <div className="contact-alert-error" role="alert">
                      {status.text}
                    </div>
                  )}

                  <div className="contact-form-grid">
                    <div className="contact-field">
                      <label htmlFor="contact-name">
                        Full Name <span className="req">*</span>
                      </label>
                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        required
                        placeholder="Jane Doe"
                        value={form.name}
                        onChange={handleChange}
                      />
                    </div>

                    <div className="contact-field">
                      <label htmlFor="contact-email">
                        Email Address <span className="req">*</span>
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        required
                        placeholder="jane@example.com"
                        value={form.email}
                        onChange={handleChange}
                      />
                    </div>

                    <div className="contact-field">
                      <label htmlFor="contact-phone">Phone Number</label>
                      <input
                        id="contact-phone"
                        name="phone"
                        type="tel"
                        placeholder="(703) 555-0199"
                        value={form.phone}
                        onChange={handleChange}
                      />
                    </div>

                    <div className="contact-field">
                      <label htmlFor="contact-topic">
                        Topic <span className="req">*</span>
                      </label>
                      <select
                        id="contact-topic"
                        name="topic"
                        required
                        value={form.topic}
                        onChange={handleChange}
                      >
                        <option value="" disabled>
                          Select a topic…
                        </option>
                        {TOPICS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="contact-field contact-field-full">
                    <label htmlFor="contact-message">
                      Message <span className="req">*</span>
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={5}
                      required
                      placeholder="How can we help you?"
                      value={form.message}
                      onChange={handleChange}
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn-contact-submit"
                    disabled={busy}
                  >
                    {busy ? (
                      <>
                        <span className="contact-spinner" aria-hidden="true" />
                        Sending Message…
                      </>
                    ) : (
                      <>
                        Send Message
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="5" y1="12" x2="19" y2="12" />
                          <polyline points="12 5 19 12 12 19" />
                        </svg>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}