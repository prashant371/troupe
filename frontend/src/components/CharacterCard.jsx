import { useNavigate } from 'react-router-dom'
import { avatarSrc } from '../api/client'
import { getInitials, truncate } from '../lib/helpers'
import './CharacterCard.css'
 
export default function CharacterCard({ character }) {
  const navigate = useNavigate()
  const avatar = avatarSrc(character.avatar_url)
 
  return (
    <div
      className="character-card glass-card glow animate-fade-in"
      id={`character-card-${character.id}`}
      onClick={() => navigate(`/character/${character.id}`)}
    >
      {/* Avatar / Cover */}
      <div className="character-card-top">
        <div className="character-card-avatar-wrap">
          {avatar
            ? <img src={avatar} alt={character.name} className="character-card-avatar" />
            : <div className="avatar-placeholder character-card-avatar" style={{ fontSize: '2rem' }}>
                {getInitials(character.name)}
              </div>
          }
        </div>
 
        {/* Tags */}
        <div className="character-card-tags">
          {character.tags && character.tags.split(',').map(tag => (
            <span key={tag} className="badge badge-purple">
              {tag.trim()}
            </span>
          ))}
        </div>
      </div>
 
      {/* Info */}
      <div className="character-card-body">
        <h3 className="character-card-name">{character.name}</h3>
        {character.tagline && (
          <p className="character-card-tagline">{truncate(character.tagline, 80)}</p>
        )}
        <div className="character-card-meta">
          <span className="character-card-owner">
            By {character.owner_name || 'Creator'}
          </span>
          <span className="character-card-visibility" style={{ textTransform: 'capitalize' }}>
            🔒 {character.visibility}
          </span>
        </div>
      </div>
 
      {/* Chat button */}
      <div className="character-card-footer">
        <button
          id={`chat-btn-${character.id}`}
          className="btn btn-primary btn-sm character-card-chat-btn"
          onClick={(e) => { e.stopPropagation(); navigate(`/character/${character.id}`) }}
        >
          View Profile →
        </button>
      </div>
    </div>
  )
}
