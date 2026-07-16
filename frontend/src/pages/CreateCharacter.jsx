import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import client from '../api/client'
import AvatarUpload from '../components/AvatarUpload'
import TagInput from '../components/TagInput'
import { CATEGORIES } from '../lib/helpers'
import './CreateCharacter.css'
 
const STEPS = ['Basic Info', 'Personality', 'Advanced', 'Preview']
 
const INITIAL = {
  name: '',
  tagline: '',
  description: '',
  personality: '',
  greeting: '',
  avatar: null,
  categories: [],
  isPublic: true,
}
 
export default function CreateCharacter() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(INITIAL)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
 
  const update = (key, value) => setForm(prev => ({ ...prev, [key]: value }))
 
  const validate = () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Name is required'
    if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters'
    return errs
  }
 
  const next = () => {
    if (step === 0) {
      const errs = validate()
      if (Object.keys(errs).length) { setErrors(errs); return }
    }
    setErrors({})
    setStep(s => Math.min(s + 1, STEPS.length - 1))
  }
 
  const back = () => setStep(s => Math.max(s - 1, 0))
 
  const handleSubmit = () => {
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); setStep(0); return }
    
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
 
    client.post('/characters', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    .then(() => navigate('/'))
    .catch(err => setErrors({ submit: err.response?.data?.error || 'Failed to create character.' }))
    .finally(() => setSubmitting(false))
  }
 
  return (
    <div className="page-wrapper">
      <div className="container create-char-container">
 
        <div className="create-char-header animate-fade-in">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>← Back</button>
          <h1>Create Character</h1>
          <p>Bring your AI character to life</p>
        </div>
 
        {/* Step Indicator */}
        <div className="step-indicator animate-fade-in">
          {STEPS.map((label, i) => (
            <div key={i} className={`step-item ${i <= step ? 'active' : ''} ${i < step ? 'done' : ''}`}>
              <div className="step-circle" onClick={() => i < step && setStep(i)}>
                {i < step ? '✓' : i + 1}
              </div>
              <span className="step-label">{label}</span>
              {i < STEPS.length - 1 && <div className="step-line" />}
            </div>
          ))}
        </div>
 
        {/* Form Panel */}
        <div className="glass-card create-char-panel animate-scale-in" key={step}>
 
          {errors.submit && <div className="form-error" style={{ marginBottom: '1rem' }}>⚠️ {errors.submit}</div>}
 
          {/* Step 0: Basic Info */}
          {step === 0 && (
            <div className="create-char-step">
              <div className="create-char-avatar-section">
                <AvatarUpload value={form.avatar} onChange={v => update('avatar', v)} name={form.name} />
                <div className="form-hint">Upload a profile picture for your character</div>
              </div>
 
              <div className="form-group">
                <label className="form-label">Character Name *</label>
                <input
                  id="char-name"
                  type="text"
                  className={`input ${errors.name ? 'input-error' : ''}`}
                  placeholder="e.g. Luna Starweaver"
                  value={form.name}
                  onChange={e => update('name', e.target.value)}
                  maxLength={50}
                />
                {errors.name && <span className="error-text">{errors.name}</span>}
              </div>
 
              <div className="form-group">
                <label className="form-label">Tagline</label>
                <input
                  id="char-tagline"
                  type="text"
                  className="input"
                  placeholder="A short, catchy description (e.g. A wise wizard from another realm)"
                  value={form.tagline}
                  onChange={e => update('tagline', e.target.value)}
                  maxLength={120}
                />
              </div>
 
              <div className="form-group">
                <label className="form-label">Categories</label>
                <TagInput
                  value={form.categories}
                  onChange={v => update('categories', v)}
                  options={CATEGORIES}
                  placeholder="Select or type categories..."
                />
              </div>
            </div>
          )}
 
          {/* Step 1: Personality */}
          {step === 1 && (
            <div className="create-char-step">
              <div className="form-group">
                <label className="form-label">Character Description</label>
                <textarea
                  id="char-description"
                  className="textarea"
                  placeholder="Describe your character's background, history, world, and key traits. The more detail, the better the AI will understand them."
                  value={form.description}
                  onChange={e => update('description', e.target.value)}
                  rows={6}
                  maxLength={2000}
                />
                <span className="form-hint">{form.description.length}/2000 characters</span>
              </div>
 
              <div className="form-group">
                <label className="form-label">Personality Traits</label>
                <textarea
                  id="char-personality"
                  className="textarea"
                  placeholder="How does your character speak, think, and behave? Include quirks, speech patterns, values, and emotional tendencies."
                  value={form.personality}
                  onChange={e => update('personality', e.target.value)}
                  rows={5}
                  maxLength={1500}
                />
                <div className="personality-presets">
                  {['Warm & caring', 'Cold & mysterious', 'Playful & witty', 'Wise & calm', 'Bold & fierce', 'Shy & gentle'].map(preset => (
                    <button
                      key={preset}
                      type="button"
                      className="preset-pill"
                      onClick={() => update('personality', form.personality ? `${form.personality}, ${preset}` : preset)}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
 
          {/* Step 2: Advanced */}
          {step === 2 && (
            <div className="create-char-step">
              <div className="form-group">
                <label className="form-label">First Message / Greeting</label>
                <textarea
                  id="char-greeting"
                  className="textarea"
                  placeholder="What does your character say when a conversation starts? Write in first-person as the character."
                  value={form.greeting}
                  onChange={e => update('greeting', e.target.value)}
                  rows={5}
                  maxLength={800}
                />
                <span className="form-hint">This will be the first thing the character says when you start a new chat.</span>
              </div>
 
              <div className="form-group">
                <label className="form-label">Visibility</label>
                <div className="visibility-options">
                  {[
                    { value: true, label: 'Public', desc: 'Shown on discover page', icon: '🌍' },
                    { value: false, label: 'Private', desc: 'Only you can see it', icon: '🔒' },
                  ].map(opt => (
                    <label key={String(opt.value)} className={`visibility-option ${form.isPublic === opt.value ? 'selected' : ''}`}>
                      <input
                        type="radio"
                        name="visibility"
                        checked={form.isPublic === opt.value}
                        onChange={() => update('isPublic', opt.value)}
                        style={{ display: 'none' }}
                      />
                      <span className="visibility-icon">{opt.icon}</span>
                      <div>
                        <div className="visibility-label">{opt.label}</div>
                        <div className="visibility-desc">{opt.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
 
          {/* Step 3: Preview */}
          {step === 3 && (
            <div className="create-char-step preview-step">
              <div className="preview-card">
                <div className="preview-avatar-wrap">
                  {form.avatar instanceof File ? (
                    <img src={URL.createObjectURL(form.avatar)} alt={form.name} className="preview-avatar" />
                  ) : (
                    <div className="avatar-placeholder preview-avatar" style={{ fontSize: '2.5rem', background: 'var(--accent-gradient)' }}>
                      {form.name?.[0]?.toUpperCase() || '?'}
                    </div>
                  )}
                </div>
                <div className="preview-info">
                  <h2 className="preview-name">{form.name || 'Unnamed Character'}</h2>
                  {form.tagline && <p className="preview-tagline">{form.tagline}</p>}
                  <div className="preview-tags">
                    {form.categories.map(c => (
                      <span key={c} className="badge badge-purple">{c}</span>
                    ))}
                  </div>
                  {form.description && (
                    <div className="preview-section">
                      <strong>Background</strong>
                      <p>{form.description}</p>
                    </div>
                  )}
                  {form.personality && (
                    <div className="preview-section">
                      <strong>Personality</strong>
                      <p>{form.personality}</p>
                    </div>
                  )}
                  {form.greeting && (
                    <div className="preview-greeting">
                      <span className="preview-greeting-label">Opening line:</span>
                      <blockquote>"{form.greeting}"</blockquote>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
 
          {/* Navigation */}
          <div className="create-char-nav">
            {step > 0 && (
              <button className="btn btn-secondary" onClick={back} disabled={submitting}>← Back</button>
            )}
            <div style={{ flex: 1 }} />
            {step < STEPS.length - 1 ? (
              <button id="next-step-btn" className="btn btn-primary" onClick={next}>
                Continue →
              </button>
            ) : (
              <button id="create-char-submit" className={`btn btn-primary btn-lg ${submitting ? 'loading' : ''}`} onClick={handleSubmit} disabled={submitting}>
                ✦ Create Character
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
