import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout({ roleTitle, modules, activeTab, setActiveTab, children, navContent }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="dash-layout">
      <aside className="dash-sidebar">
        <div style={{ padding: '0 8px' }}>
          <h3 style={{ color: 'var(--color-gold)', fontSize: '1rem' }}>{roleTitle}</h3>
          <p style={{ fontSize: '0.8rem', opacity: 0.8, marginTop: '4px' }}>{user?.fullName}</p>
        </div>

        <nav className="dash-nav">
          {navContent}
          {modules.map((mod) => (
            <button
              key={mod.key}
              type="button"
              className={`dash-link ${activeTab === mod.key ? 'active' : ''}`}
              onClick={() => setActiveTab(mod.key)}
            >
              {mod.label}
            </button>
          ))}
        </nav>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '20px' }}>
          <Link to="/" className="dash-link" style={{ textAlign: 'center', border: '1px solid rgba(255,255,255,0.2)' }}>
            View Public Site
          </Link>
          <button type="button" className="btn btn-danger" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </aside>

      <div className="dash-body">
        <header className="dash-topbar">
          <strong>{roleTitle} Workspace</strong>
          <span style={{ fontSize: '0.9rem', color: 'var(--color-muted)' }}>
            {user?.email} ({user?.role})
          </span>
        </header>
        <main className="dash-main">{children}</main>
      </div>
    </div>
  );
}