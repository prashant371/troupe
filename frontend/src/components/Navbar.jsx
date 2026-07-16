import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Navbar.css'

const navLinks = [
  { to: '/', label: 'Discover', icon: '🏠' },
  { to: '/scenes', label: 'Scenes', icon: '🌍' },
  { to: '/personas', label: 'Personas', icon: '👤' },
]

export default function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, logout, isAuthenticated } = useAuth()

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        {/* Logo */}
        <Link to="/" className="navbar-logo">
          <span className="navbar-logo-icon">✦</span>
          <span className="navbar-logo-text">Troupe</span>
        </Link>

        {/* Desktop Nav */}
        <div className="navbar-links">
          {navLinks.map(link => (
            <Link
              key={link.to}
              to={link.to}
              className={`navbar-link ${location.pathname === link.to ? 'active' : ''}`}
            >
              <span>{link.icon}</span> {link.label}
            </Link>
          ))}
        </div>

        {/* Right Actions */}
        <div className="navbar-actions">
          {isAuthenticated ? (
            <>
              <button
                id="create-character-btn"
                className="btn btn-primary btn-sm"
                onClick={() => navigate('/create-character')}
              >
                <span>+</span> Create
              </button>

              <span className="navbar-user-greeting" style={{ color: 'var(--text)', fontSize: '0.9rem', fontWeight: 500 }}>
                Hi, {user.username}
              </span>

              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
            </>
          )}

          {/* Mobile hamburger */}
          <button
            className="navbar-hamburger"
            onClick={() => setMenuOpen(!menuOpen)}
            id="mobile-menu-btn"
            aria-label="Toggle menu"
          >
            <span className={`hamburger-line ${menuOpen ? 'open' : ''}`}></span>
            <span className={`hamburger-line ${menuOpen ? 'open' : ''}`}></span>
            <span className={`hamburger-line ${menuOpen ? 'open' : ''}`}></span>
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="navbar-mobile-menu animate-fade-in">
          {navLinks.map(link => (
            <Link
              key={link.to}
              to={link.to}
              className="navbar-mobile-link"
              onClick={() => setMenuOpen(false)}
            >
              {link.icon} {link.label}
            </Link>
          ))}
          {isAuthenticated ? (
            <>
              <Link to="/create-character" className="navbar-mobile-link" onClick={() => setMenuOpen(false)}>
                ✦ Create Character
              </Link>
              <div
                className="navbar-mobile-link"
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                  navigate('/login');
                }}
              >
                🚪 Logout ({user.username})
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="navbar-mobile-link" onClick={() => setMenuOpen(false)}>
                🔑 Login
              </Link>
              <Link to="/register" className="navbar-mobile-link" onClick={() => setMenuOpen(false)}>
                📝 Register
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  )
}
