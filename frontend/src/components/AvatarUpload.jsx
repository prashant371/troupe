import { useRef, useEffect, useState } from 'react'
import { getInitials } from '../lib/helpers'
import { avatarSrc } from '../api/client'
import './AvatarUpload.css'
 
export default function AvatarUpload({ value, onChange, name = '' }) {
  const inputRef = useRef()
  const [preview, setPreview] = useState(null)
 
  useEffect(() => {
    if (!value) {
      setPreview(null)
      return
    }
 
    if (value instanceof File) {
      const url = URL.createObjectURL(value)
      setPreview(url)
      return () => URL.revokeObjectURL(url)
    } else {
      setPreview(avatarSrc(value))
    }
  }, [value])
 
  const handleFile = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return
    onChange(file)
  }
 
  return (
    <div className="avatar-upload" id="avatar-upload">
      <div
        className="avatar-upload-preview"
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && inputRef.current?.click()}
      >
        {preview
          ? <img src={preview} alt="Avatar" className="avatar-upload-img" />
          : <div className="avatar-upload-placeholder">
              <span className="avatar-upload-initials">{getInitials(name) || '+'}</span>
              <span className="avatar-upload-hint">Upload</span>
            </div>
        }
        <div className="avatar-upload-overlay">
          <span>📷</span>
        </div>
      </div>
 
      {value && (
        <button
          type="button"
          className="btn btn-ghost btn-sm avatar-upload-remove"
          onClick={() => onChange(null)}
        >
          Remove
        </button>
      )}
 
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        style={{ display: 'none' }}
        id="avatar-file-input"
      />
    </div>
  )
}
