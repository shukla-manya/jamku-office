import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../authContext.jsx';
import Footer from '../components/Footer.jsx';

export default function Login() {
  const { token, login } = useAuth();
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  if (token) return <Navigate to="/" replace />;

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await login(mobile.trim(), password);
    } catch {
      setErr('Invalid mobile or password');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-page-main">
        <div className="auth-card">
          <h2>Sign in</h2>
          <p className="muted">Mobile number and password</p>
          <form onSubmit={onSubmit} style={{ marginTop: '1.25rem' }}>
            <div className="form-row">
              <label htmlFor="m">Mobile</label>
              <input
                id="m"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
            <div className="form-row">
              <label htmlFor="p">Password</label>
              <input
                id="p"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
            {err && <div className="error">{err}</div>}
            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
              Continue
            </button>
          </form>
          <p className="muted" style={{ marginTop: '1rem' }}>
            <Link to="/forgot">Forgot password?</Link>
          </p>
        </div>
      </div>
      <Footer />
    </div>
  );
}
