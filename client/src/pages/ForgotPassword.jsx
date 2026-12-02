import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import Footer from '../components/Footer.jsx';

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [mobile, setMobile] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const requestOtp = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const { data } = await api.post('/auth/forgot-password', { mobile: mobile.trim() });
      setMsg(data.message + (data.devOtp ? ` (dev OTP: ${data.devOtp})` : ''));
      setStep(2);
    } catch {
      setErr('Could not send OTP');
    }
  };

  const reset = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await api.post('/auth/reset-password', {
        mobile: mobile.trim(),
        code: code.trim(),
        newPassword: pw,
      });
      setMsg('Password updated. You can sign in.');
      setStep(3);
    } catch {
      setErr('Invalid OTP or weak password (min 6 chars)');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-page-main">
        <div className="auth-card">
          <h2>Reset password</h2>
          <p className="muted">OTP is printed in the API console when SMTP is not configured.</p>
          {step === 1 && (
            <form onSubmit={requestOtp} style={{ marginTop: '1.25rem' }}>
              <div className="form-row">
                <label>Mobile</label>
                <input value={mobile} onChange={(e) => setMobile(e.target.value)} required />
              </div>
              {err && <div className="error">{err}</div>}
              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
                Send OTP
              </button>
            </form>
          )}
          {step === 2 && (
            <form onSubmit={reset} style={{ marginTop: '1.25rem' }}>
              <p className="muted">{msg}</p>
              <div className="form-row">
                <label>OTP</label>
                <input value={code} onChange={(e) => setCode(e.target.value)} required />
              </div>
              <div className="form-row">
                <label>New password</label>
                <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={6} />
              </div>
              {err && <div className="error">{err}</div>}
              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
                Update password
              </button>
            </form>
          )}
          {step === 3 && <p style={{ marginTop: '1rem' }}>{msg}</p>}
          <p style={{ marginTop: '1rem' }}>
            <Link to="/login">Back to login</Link>
          </p>
        </div>
      </div>
      <Footer />
    </div>
  );
}
