import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('Admin@16090912');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const user = await login(email, password);
      if (user.role === 'SUPER_ADMIN') navigate('/admin');
      else if (user.role === 'CHURCH_STAFF') navigate('/church-staff');
      else if (user.role === 'PRESCHOOL_STAFF') navigate('/preschool-staff');
      else navigate('/member');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password.');
    }
  };

  return (
    <div>
      <SiteHeader />
      <main className="container" style={{ minHeight: '60vh' }}>
        <div className="card" style={{ maxWidth: '440px', margin: '40px auto' }}>
          <h2 style={{ color: 'var(--color-navy)', marginBottom: '6px' }}>Portal Login</h2>
          <p style={{ color: 'var(--color-muted)', fontSize: '0.9rem', marginBottom: '18px' }}>
            Sign in with your St. John Lutheran account.
          </p>

          {error && (
            <div
              style={{
                background: '#fee2e2',
                color: '#991b1b',
                padding: '10px',
                borderRadius: 'var(--radius)',
                marginBottom: '14px',
                fontSize: '0.9rem',
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                className="form-control"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@sjlc.com"
              />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                className="form-control"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Sign In
            </button>
          </form>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}