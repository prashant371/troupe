import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import client from '../api/client'
import AvatarUpload from '../components/AvatarUpload'
import TagInput from '../components/TagInput'
import { CATEGORIES } from '../lib/helpers'
import './CreateCharacter.css'
 
export default function EditCharacter() {
  const { id } = useParams()
  const navigate = useNavigate()
 
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
 
  useEffect(() => {
    setLoading(true)
    client.get(`/characters/${id}`)
      .then(res => {
        const char = res.data.character
        setForm({
          name: char.name || '',
          tagline: char.tagline || '',
          description: char.description || '',
          personality: char.personality || '',
          greeting: char.greeting || '',
          avatar: char.avatar_url || null,
          categories: char.tags ? char.tags.split(',') : [],
          isPublic: char.visibility === 'public',
        })
      })
      .catch(err => {
        setError(err.response?.data?.error || 'Character not found')
      })
      .finally(() => {
        setLoading(false)
      })
  }, [id])
 
  if (loading) return <div className="page-loading">Loading character details…</div>
 
  if (error || !form) {
    return (
      <div className="page-wrapper"><div className="container">
        <div className="empty-state">
          <div className="empty-icon">😕</div>
          <h3>{error || 'Character not found'}</h3>
          <button className="btn btn-primary" onClick={() => navigate('/')}>Go Home</button>
        </div>
      </div></div>
    )
  }
 
  const update = (k, v) => setForm(p => ({ ...p, [k]: v }))
 
  const handleSave = () => {
    if (!form.name.trim()) return
 
    setSubmitting(true)
    const formData = new FormData()
    formData.append('name', form.name)
    formData.append('tagline', form.tagline)
    formData.append('description', form.description)
    formData.append('personality', form.personality)
    formData.append('greeting', form.greeting)
    formData.append('visibility', form.isPublic ? 'public' : 'private')
    formData.append('tags', form.categories.join(','))
    if (form.avatar instanceof File) {
      formData.append('avatar', form.avatar)
    }
 
    client.put(`/characters/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    .then(() => navigate(`/character/${id}`))
    .catch(err => setError(err.response?.data?.error || 'Failed to update character.'))
    .finally(() => setSubmitting(false))
  }
 
  return (
    <div className="page-wrapper">
      <div className="container create-char-container">
        <div className="create-char-header animate-fade-in">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>← Back</button>
          <h1>Edit Character</h1>
          <p>Update your character's details</p>
        </div>
 
        <div className="glass-card create-char-panel animate-scale-in">
          {error && <div className="form-error" style={{ marginBottom: '1.5rem' }}>⚠️ {error}</div>}
 
          <div className="create-char-step">
            <div className="create-char-avatar-section">
              <AvatarUpload value={form.avatar} onChange={v => update('avatar', v)} name={form.name} />
            </div>
 
            <div className="form-group">
              <label className="form-label">Character Name *</label>
              <input id="edit-char-name" type="text" className="input" value={form.name} onChange={e => update('name', e.target.value)} maxLength={50} />
            </div>
            <div className="form-group">
              <label className="form-label">Tagline</label>
              <input id="edit-char-tagline" type="text" className="input" value={form.tagline} onChange={e => update('tagline', e.target.value)} maxLength={120} />
            </div>
            <div className="form-group">
              <label className="form-label">Categories</label>
              <TagInput value={form.categories} onChange={v => update('categories', v)} options={CATEGORIES} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea id="edit-char-desc" className="textarea" value={form.description} onChange={e => update('description', e.target.value)} rows={5} maxLength={2000} />
            </div>
            <div className="form-group">
              <label className="form-label">Personality</label>
              <textarea id="edit-char-personality" className="textarea" value={form.personality} onChange={e => update('personality', e.target.value)} rows={4} maxLength={1500} />
            </div>
            <div className="form-group">
              <label className="form-label">Greeting / First Message</label>
              <textarea id="edit-char-greeting" className="textarea" value={form.greeting} onChange={e => update('greeting', e.target.value)} rows={3} maxLength={800} />
            </div>
          </div>
 
          <div className="create-char-nav">
            <button className="btn btn-ghost" onClick={() => navigate(-1)} disabled={submitting}>Cancel</button>
            <div style={{ flex: 1 }} />
            <button id="save-edit-btn" className={`btn btn-primary btn-lg ${submitting ? 'loading' : ''}`} onClick={handleSave} disabled={submitting}>
              {submitting ? 'Saving...' : '✓ Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
