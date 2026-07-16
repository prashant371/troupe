import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import client, { avatarSrc } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { getInitials } from '../lib/helpers'
import './CharacterDetail.css'
 
export default function CharacterDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
 
  const [character, setCharacter] = useState(null)
  const [isOwner, setIsOwner] = useState(false)
  const [personas, setPersonas] = useState([])
  const [scenes, setScenes] = useState([])
  const [selectedPersonaId, setSelectedPersonaId] = useState('')
  const [selectedSceneId, setSelectedSceneId] = useState('')
  
  const [loading, setLoading] = useState(true)
  const [chatStarting, setChatStarting] = useState(false)
  const [error, setError] = useState('')
 
  useEffect(() => {
    setLoading(true)
    setError('')
    
    // Fetch character details
    client.get(`/characters/${id}`)
      .then(res => {
        setCharacter(res.data.character)
        setIsOwner(res.data.isOwner)
      })
      .catch(err => {
        setError(err.response?.data?.error || 'Character not found')
      })
      .finally(() => {
        setLoading(false)
      })
 
    if (isAuthenticated) {
      // Fetch user's personas
      client.get('/personas')
        .then(res => {
          setPersonas(res.data.personas)
          const def = res.data.personas.find(p => p.is_default)
          if (def) setSelectedPersonaId(def.id)
        })
        .catch(err => console.error(err))
 
      // Fetch scenes for this character
      client.get(`/scenes?characterId=${id}`)
        .then(res => {
          setScenes(res.data.scenes)
        })
        .catch(err => console.error(err))
    }
  }, [id, isAuthenticated])
 
  const handleChatNow = async () => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
 
    setChatStarting(true)
    try {
      const res = await client.post('/conversations', {
        characterId: id,
        personaId: selectedPersonaId || null,
        sceneId: selectedSceneId || null
      })
      const conversationId = res.data.conversation.id
      navigate(`/chat/${conversationId}`)
    } catch (err) {
      setError(err.response?.data?.error || 'Could not start conversation.')
    } finally {
      setChatStarting(false)
    }
  }
 
  const handleDelete = () => {
    if (window.confirm(`Delete "${character.name}"? This cannot be undone.`)) {
      client.delete(`/characters/${id}`)
        .then(() => navigate('/'))
        .catch(err => alert(err.response?.data?.error || 'Failed to delete'))
    }
  }
 
  if (loading) return <div className="page-loading">Loading character profile…</div>
 
  if (!character) {
    return (
      <div className="page-wrapper">
        <div className="container">
          <div className="empty-state">
            <div className="empty-icon">😕</div>
            <h3>{error || 'Character not found'}</h3>
            <button className="btn btn-primary" onClick={() => navigate('/')}>← Go Home</button>
          </div>
        </div>
      </div>
    )
  }
 
  const avatar = avatarSrc(character.avatar_url)
 
  return (
    <div className="page-wrapper">
      <div className="container char-detail-container">
        <button className="btn btn-ghost btn-sm back-btn animate-fade-in" onClick={() => navigate('/')}>
          ← Back to Discover
        </button>
 
        {/* Hero Card */}
        <div className="char-detail-hero glass-card animate-fade-in">
          <div className="char-detail-avatar-wrap">
            {avatar
              ? <img src={avatar} alt={character.name} className="char-detail-avatar" />
              : <div className="avatar-placeholder char-detail-avatar" style={{ background: 'var(--accent-gradient)', fontSize: '3rem' }}>
                  {getInitials(character.name)}
                </div>
            }
          </div>
          <div className="char-detail-info">
            <div className="char-detail-tags">
              {character.tags && character.tags.split(',').map(tag => (
                <span key={tag} className="badge badge-purple">
                  {tag.trim()}
                </span>
              ))}
              <span className={`badge ${character.visibility === 'public' ? 'badge-teal' : 'badge-purple'}`}>
                {character.visibility === 'public' ? '🌍 Public' : '🔒 Private'}
              </span>
            </div>
            <h1 className="char-detail-name">{character.name}</h1>
            {character.tagline && <p className="char-detail-tagline">{character.tagline}</p>}
 
            <div className="char-detail-actions" style={{ gap: '1rem', flexWrap: 'wrap', marginTop: '2rem' }}>
              <button
                id="chat-with-btn"
                className={`btn btn-primary btn-lg ${chatStarting ? 'loading' : ''}`}
                onClick={handleChatNow}
                disabled={chatStarting}
              >
                💬 Chat Now
              </button>
              {isOwner && (
                <>
                  <button
                    id="edit-char-btn"
                    className="btn btn-secondary btn-lg"
                    onClick={() => navigate(`/edit-character/${id}`)}
                  >
                    ✏️ Edit
                  </button>
                  <button className="btn btn-danger btn-lg" onClick={handleDelete}>
                    🗑 Delete
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
 
        {/* Scenes and Persona Configurator */}
        {isAuthenticated && (
          <div className="glass-card animate-fade-in" style={{ marginTop: '2rem', padding: '2rem' }}>
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              ⚙️ Conversation Setup
            </h3>
            <div className="setup-options" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
              <div className="form-group">
                <label className="form-label">Select Your Persona</label>
                <select
                  className="select"
                  value={selectedPersonaId}
                  onChange={e => setSelectedPersonaId(e.target.value)}
                >
                  <option value="">User (No Custom Persona)</option>
                  {personas.map(p => (
                    <option key={p.id} value={p.id}>{p.name} {p.is_default ? '(Default)' : ''}</option>
                  ))}
                </select>
              </div>
 
              <div className="form-group">
                <label className="form-label">Select Situation/Scene</label>
                <select
                  className="select"
                  value={selectedSceneId}
                  onChange={e => setSelectedSceneId(e.target.value)}
                >
                  <option value="">No Custom Scene (Default Setting)</option>
                  {scenes.map(s => (
                    <option key={s.id} value={s.id}>{s.title}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
 
        {/* Details */}
        <div className="char-detail-sections">
          {character.description && (
            <div className="glass-card char-detail-section animate-fade-in">
              <h3>Background / Description</h3>
              <p>{character.description}</p>
            </div>
          )}
 
          {character.example_dialogue && (
            <div className="glass-card char-detail-section animate-fade-in">
              <h3>Example Lines</h3>
              <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', color: 'var(--text-muted)' }}>
                {character.example_dialogue}
              </pre>
            </div>
          )}
 
          {character.greeting && (
            <div className="glass-card char-detail-section animate-fade-in">
              <h3>Greeting</h3>
              <blockquote className="char-greeting-quote">"{character.greeting}"</blockquote>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
