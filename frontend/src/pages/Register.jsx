import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './CreateCharacter.css' // Reuse form styles
 
export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
 
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(username, email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to register. Please try again.');
    } finally {
      setLoading(false);
    }
  };
 
  return (
    <div className="page-wrapper">
      <div className="container" style={{ maxWidth: '480px', marginTop: '4rem' }}>
        <div className="glass-card animate-fade-in" style={{ padding: '2.5rem' }}>
          <div className="setup-header" style={{ marginBottom: '2rem', textAlign: 'center' }}>
            <h2 className="gradient-text" style={{ fontSize: '2rem', fontWeight: 800 }}>Create Account</h2>
            <p style={{ color: 'var(--text-muted)' }}>Get started with your custom AI characters</p>
          </div>
 
          {error && <div className="form-error" style={{ marginBottom: '1.5rem' }}>⚠️ {error}</div>}
 
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Username</label>
              <input
                type="text"
                className="input"
                required
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Enter a username"
              />
            </div>
 
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className="input"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Enter your email"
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
                placeholder="At least 6 characters"
              />
            </div>
 
            <button
              type="submit"
              className={`btn btn-primary btn-lg btn-block ${loading ? 'loading' : ''}`}
              disabled={loading}
              style={{ marginTop: '1.5rem', width: '100%' }}
            >
              {loading ? 'Creating Account...' : 'Register'}
            </button>
          </form>
 
          <p style={{ marginTop: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            Already have an account? <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>Login here</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
