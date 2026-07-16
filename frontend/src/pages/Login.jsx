import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './CreateCharacter.css' // Reuse form styles
 
export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
 
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(emailOrUsername, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to login. Please try again.');
    } finally {
      setLoading(false);
    }
  };
 
  return (
    <div className="page-wrapper">
      <div className="container" style={{ maxWidth: '480px', marginTop: '4rem' }}>
        <div className="glass-card animate-fade-in" style={{ padding: '2.5rem' }}>
          <div className="setup-header" style={{ marginBottom: '2rem', textAlign: 'center' }}>
            <h2 className="gradient-text" style={{ fontSize: '2rem', fontWeight: 800 }}>Welcome Back</h2>
            <p style={{ color: 'var(--text-muted)' }}>Login to chat with your characters</p>
          </div>
 
          {error && <div className="form-error" style={{ marginBottom: '1.5rem' }}>⚠️ {error}</div>}
 
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email or Username</label>
              <input
                type="text"
                className="input"
                required
                value={emailOrUsername}
                onChange={e => setEmailOrUsername(e.target.value)}
                placeholder="Enter your email or username"
              />
            </div>
 
            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="input"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
 
            <button
              type="submit"
              className={`btn btn-primary btn-lg btn-block ${loading ? 'loading' : ''}`}
              disabled={loading}
              style={{ marginTop: '1.5rem', width: '100%' }}
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
 
          <p style={{ marginTop: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            Don't have an account? <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>Register here</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
