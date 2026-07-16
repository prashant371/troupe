import { useState, useEffect } from 'react'
import client from '../api/client'
import './Scenes.css'
 
const INITIAL_SCENE = { title: '', description: '' }
 
export default function Scenes() {
  const [myCharacters, setMyCharacters] = useState([])
  const [selectedCharId, setSelectedCharId] = useState('')
  const [scenes, setScenes] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(INITIAL_SCENE)
  
  const [loadingChars, setLoadingChars] = useState(true)
  const [loadingScenes, setLoadingScenes] = useState(false)
  const [error, setError] = useState('')
 
  // Fetch my characters
  useEffect(() => {
    setLoadingChars(true)
    client.get('/characters?mine=1')
      .then(res => {
        setMyCharacters(res.data.characters)
        if (res.data.characters.length > 0) {
          setSelectedCharId(res.data.characters[0].id)
        }
      })
      .catch(err => console.error(err))
      .finally(() => setLoadingChars(false))
  }, [])
 
  // Fetch scenes for selected character
  useEffect(() => {
    if (!selectedCharId) {
      setScenes([])
      return
    }
    
    setLoadingScenes(true)
    client.get(`/scenes?characterId=${selectedCharId}`)
      .then(res => {
        setScenes(res.data.scenes)
      })
      .catch(err => console.error(err))
      .finally(() => setLoadingScenes(false))
  }, [selectedCharId])
 
  const update = (k, v) => setForm(p => ({ ...p, [k]: v }))
 
  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.description.trim() || !selectedCharId) return
 
    client.post('/scenes', {
      characterId: selectedCharId,
      title: form.title,
      description: form.description
    })
      .then(() => {
        setForm(INITIAL_SCENE)
        setShowForm(false)
        // Refresh scenes
        return client.get(`/scenes?characterId=${selectedCharId}`)
      })
      .then(res => setScenes(res.data.scenes))
      .catch(err => setError(err.response?.data?.error || 'Failed to create scene'))
  }
 
  const handleDelete = (sceneId) => {
    if (window.confirm('Delete this scene?')) {
      client.delete(`/scenes/${sceneId}`)
        .then(() => {
          setScenes(prev => prev.filter(s => s.id !== sceneId))
        })
        .catch(err => alert(err.response?.data?.error || 'Failed to delete scene'))
    }
  }
 
  if (loadingChars) return <div className="page-loading">Loading characters…</div>
 
  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="scenes-header animate-fade-in">
          <div>
            <h1>🌍 Character Scenes</h1>
            <p>Create situational contexts and settings for conversations with specific characters.</p>
          </div>
          {selectedCharId && (
            <button
              id="add-scene-btn"
              className="btn btn-primary"
              onClick={() => { setShowForm(!showForm); setForm(INITIAL_SCENE) }}
            >
              + New Scene
            </button>
          )}
        </div>
 
        {/* Character Selection */}
        <div className="glass-card animate-fade-in" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
          <div className="form-group" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <label className="form-label" style={{ margin: 0 }}>Manage scenes for character:</label>
            {myCharacters.length === 0 ? (
              <span style={{ color: 'var(--text-muted)' }}>You must create a character first to manage scenes.</span>
            ) : (
              <select
                className="select"
                style={{ maxWidth: '300px' }}
                value={selectedCharId}
                onChange={e => setSelectedCharId(e.target.value)}
              >
                {myCharacters.map(char => (
                  <option key={char.id} value={char.id}>{char.name}</option>
                ))}
              </select>
            )}
          </div>
        </div>
 
        {error && <div className="form-error" style={{ marginBottom: '1.5rem' }}>⚠️ {error}</div>}
 
        {/* Scene Form */}
        {showForm && (
          <div className="glass-card scene-form-card animate-scale-in" style={{ marginBottom: '2rem' }}>
            <h3>Create New Scene</h3>
            <form onSubmit={handleSubmit} className="scene-form">
              <div className="form-group">
                <label className="form-label">Scene Title *</label>
                <input
                  id="scene-name"
                  type="text"
                  className="input"
                  placeholder="e.g. A rainy night in Baker Street"
                  value={form.title}
                  onChange={e => update('title', e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description / Situation *</label>
                <textarea
                  id="scene-description"
                  className="textarea"
                  placeholder="Describe the setting, what is happening, what is the role of character and user..."
                  value={form.description}
                  onChange={e => update('description', e.target.value)}
                  rows={4}
                  required
                />
              </div>
              <div className="scene-form-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button id="save-scene-btn" type="submit" className="btn btn-primary">
                  + Create Scene
                </button>
              </div>
            </form>
          </div>
        )}
 
        {/* Scenes Grid */}
        {loadingScenes ? (
          <div className="page-loading">Loading scenes…</div>
        ) : !selectedCharId ? (
          <div className="empty-state animate-fade-in">
            <div className="empty-icon">🎭</div>
            <h3>No character selected</h3>
            <p>Create or select a character to start setting up scenes.</p>
          </div>
        ) : scenes.length === 0 && !showForm ? (
          <div className="empty-state animate-fade-in">
            <div className="empty-icon">🌍</div>
            <h3>No scenes for this character yet</h3>
            <p>Create a scene to set custom situational backdrops for your chats.</p>
            <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Create Scene</button>
          </div>
        ) : (
          <div className="scenes-grid">
            {scenes.map(scene => (
              <div key={scene.id} id={`scene-${scene.id}`} className="glass-card glow scene-card animate-fade-in">
                <h3 className="scene-card-name" style={{ marginTop: 0 }}>{scene.title}</h3>
                {scene.description && <p className="scene-card-desc" style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>{scene.description}</p>}
                <div className="scene-card-actions" style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(scene.id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
