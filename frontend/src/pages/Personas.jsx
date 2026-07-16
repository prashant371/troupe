import { useState, useEffect } from 'react'
import client, { avatarSrc } from '../api/client'
import AvatarUpload from '../components/AvatarUpload'
import { getInitials } from '../lib/helpers'
import './Personas.css'
 
const INITIAL = { name: '', description: '', avatar: null, is_default: false }
 
export default function Personas() {
  const [personas, setPersonas] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(INITIAL)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
 
  const fetchPersonas = () => {
    setLoading(true)
    client.get('/personas')
      .then(res => setPersonas(res.data.personas))
      .catch(err => setError(err.response?.data?.error || 'Failed to fetch personas'))
      .finally(() => setLoading(false))
  }
 
  useEffect(() => {
    fetchPersonas()
  }, [])
 
  const update = (k, v) => setForm(p => ({ ...p, [k]: v }))
 
  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
 
    setSubmitting(true)
    const formData = new FormData()
    formData.append('name', form.name)
    formData.append('description', form.description)
    formData.append('is_default', form.is_default ? 'true' : 'false')
    if (form.avatar instanceof File) {
      formData.append('avatar', form.avatar)
    }
 
    const request = editingId
      ? client.put(`/personas/${editingId}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      : client.post('/personas', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
 
    request
      .then(() => {
        setForm(INITIAL)
        setEditingId(null)
        setShowForm(false)
        fetchPersonas()
      })
      .catch(err => setError(err.response?.data?.error || 'Failed to save persona'))
      .finally(() => setSubmitting(false))
  }
 
  const startEdit = (persona) => {
    setForm({
      name: persona.name,
      description: persona.description || '',
      avatar: persona.avatar_url || null,
      is_default: !!persona.is_default
    })
    setEditingId(persona.id)
    setShowForm(true)
  }
 
  const handleDelete = (personaId) => {
    if (window.confirm('Delete this persona?')) {
      client.delete(`/personas/${personaId}`)
        .then(() => fetchPersonas())
        .catch(err => alert(err.response?.data?.error || 'Failed to delete persona'))
    }
  }
 
  const handleSetDefault = (personaId) => {
    client.put(`/personas/${personaId}`, { is_default: true })
      .then(() => fetchPersonas())
      .catch(err => alert(err.response?.data?.error || 'Failed to update default persona'))
  }
 
  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="personas-header animate-fade-in">
          <div>
            <h1>👤 Personas</h1>
            <p>Create alternate identities for yourself to use when chatting with characters.</p>
          </div>
          <button
            id="add-persona-btn"
            className="btn btn-primary"
            onClick={() => { setShowForm(!showForm); setEditingId(null); setForm(INITIAL); setError('') }}
          >
            + New Persona
          </button>
        </div>
 
        {error && <div className="form-error" style={{ marginBottom: '1.5rem' }}>⚠️ {error}</div>}
 
        {/* Persona Form */}
        {showForm && (
          <div className="glass-card persona-form-card animate-scale-in">
            <h3>{editingId ? 'Edit Persona' : 'Create New Persona'}</h3>
            <form onSubmit={handleSubmit} className="persona-form">
              <div className="persona-form-avatar">
                <AvatarUpload value={form.avatar} onChange={v => update('avatar', v)} name={form.name} />
              </div>
              <div className="persona-form-fields">
                <div className="form-group">
                  <label className="form-label">Persona Name *</label>
                  <input
                    id="persona-name"
                    type="text"
                    className="input"
                    placeholder="Your name in this persona"
                    value={form.name}
                    onChange={e => update('name', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    id="persona-description"
                    className="textarea"
                    placeholder="How would you describe this persona? (background, personality, who you are in this role)"
                    value={form.description}
                    onChange={e => update('description', e.target.value)}
                    rows={3}
                  />
                </div>
                <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    id="persona-is-default"
                    checked={form.is_default}
                    onChange={e => update('is_default', e.target.checked)}
                  />
                  <label htmlFor="persona-is-default" className="form-label" style={{ margin: 0 }}>Set as Default Persona</label>
                </div>
                <div className="persona-form-actions">
                  <button type="button" className="btn btn-ghost" onClick={() => { setShowForm(false); setEditingId(null) }} disabled={submitting}>
                    Cancel
                  </button>
                  <button id="save-persona-btn" type="submit" className={`btn btn-primary ${submitting ? 'loading' : ''}`} disabled={submitting}>
                    {editingId ? 'Save Changes' : 'Create Persona'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
 
        {/* Personas List */}
        {loading ? (
          <div className="page-loading">Loading personas…</div>
        ) : personas.length === 0 && !showForm ? (
          <div className="empty-state animate-fade-in">
            <div className="empty-icon">👤</div>
            <h3>No personas yet</h3>
            <p>Create a persona to present yourself differently in each conversation.</p>
            <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Create Persona</button>
          </div>
        ) : (
          <div className="personas-list">
            {personas.map(persona => {
              const isDefault = !!persona.is_default
              const avatar = avatarSrc(persona.avatar_url)
              return (
                <div
                  key={persona.id}
                  id={`persona-${persona.id}`}
                  className={`glass-card glow persona-card animate-fade-in ${isDefault ? 'persona-active' : ''}`}
                >
                  <div className="persona-card-left">
                    {avatar
                      ? <img src={avatar} alt={persona.name} className="avatar avatar-lg" />
                      : <div className="avatar-placeholder avatar-lg" style={{ background: 'var(--accent-gradient)', fontSize: '1.5rem' }}>
                          {getInitials(persona.name)}
                        </div>
                    }
                  </div>
                  <div className="persona-card-info">
                    <div className="persona-card-top">
                      <h3>{persona.name}</h3>
                      {isDefault && <span className="badge badge-teal">✦ Default</span>}
                    </div>
                    {persona.description && <p className="persona-desc">{persona.description}</p>}
                  </div>
                  <div className="persona-card-actions">
                    {!isDefault && (
                      <button
                        id={`set-active-${persona.id}`}
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleSetDefault(persona.id)}
                      >
                        Make Default
                      </button>
                    )}
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(persona)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(persona.id)}>Delete</button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
