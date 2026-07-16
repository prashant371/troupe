import { useState, useEffect } from 'react'
import client from '../api/client'
import { useAuth } from '../context/AuthContext'
import './Settings.css'
 
export default function Settings() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
 
  useEffect(() => {
    // Fetch user stats if logged in
    if (user) {
      setLoading(true)
      // Let's make individual requests to fetch counts, or get overview
      Promise.all([
        client.get('/characters?mine=1'),
        client.get('/personas'),
        client.get('/conversations')
      ])
        .then(([charsRes, personasRes, convsRes]) => {
          setStats({
            characters: charsRes.data.characters.length,
            personas: personasRes.data.personas.length,
            conversations: convsRes.data.conversations.length
          })
        })
        .catch(err => console.error(err))
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [user])
 
  return (
    <div className="page-wrapper">
      <div className="container settings-container">
        <div className="settings-header animate-fade-in">
          <h1>⚙️ Profile & Settings</h1>
          <p>Manage your account, view stats, and check configuration status.</p>
        </div>
 
        {/* User Profile Card */}
        {user && (
          <section className="glass-card settings-section animate-fade-in">
            <div className="settings-section-header">
              <span className="settings-section-icon">👤</span>
              <div>
                <h3>Account Information</h3>
                <p className="settings-section-sub">Logged in user credentials</p>
              </div>
            </div>
            <div style={{ marginTop: '1rem', display: 'grid', gap: '0.75rem' }}>
              <div><strong>Username:</strong> {user.username}</div>
              <div><strong>Email:</strong> {user.email}</div>
              <div><strong>Member Since:</strong> {new Date(user.created_at).toLocaleDateString()}</div>
            </div>
          </section>
        )}
 
        {/* API Status */}
        <section className="glass-card settings-section animate-fade-in">
          <div className="settings-section-header">
            <span className="settings-section-icon">🤖</span>
            <div>
              <h3>API Connection (Gemini)</h3>
              <p className="settings-section-sub">API keys are managed securely on the server-side.</p>
            </div>
          </div>
          <div style={{ marginTop: '1rem' }} className="api-key-status">
            <span className="status-dot" style={{ background: '#22c55e' }}></span>
            Server API Key configured securely via environment variables (`backend/.env`)
          </div>
        </section>
 
        {/* Stats */}
        {user && stats && (
          <section className="glass-card settings-section animate-fade-in">
            <div className="settings-section-header">
              <span className="settings-section-icon">📊</span>
              <div><h3>Your Data Stats</h3></div>
            </div>
            <div className="data-stats">
              {[
                { label: 'Characters', value: stats.characters, icon: '🎭' },
                { label: 'Personas', value: stats.personas, icon: '👤' },
                { label: 'Conversations', value: stats.conversations, icon: '💬' },
              ].map(stat => (
                <div key={stat.label} className="data-stat-item">
                  <span className="data-stat-icon">{stat.icon}</span>
                  <span className="data-stat-num">{stat.value}</span>
                  <span className="data-stat-label">{stat.label}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
