import { avatarSrc } from '../api/client'
import './ChatBubble.css'
 
export default function ChatBubble({ message, characterName, characterAvatar }) {
  const isCharacter = message.role === 'character'
  const isUser = message.role === 'user'
  const avatar = avatarSrc(characterAvatar)
 
  return (
    <div className={`chat-bubble-wrap ${isUser ? 'user-wrap' : 'assistant-wrap'}`}>
      {isCharacter && (
        <div className="bubble-avatar">
          {avatar
            ? <img src={avatar} alt={characterName} className="avatar avatar-sm" />
            : <div className="avatar-placeholder avatar-sm" style={{ fontSize: '0.7rem' }}>
                {characterName?.[0]?.toUpperCase() || '?'}
              </div>
          }
        </div>
      )}
 
      <div className={`chat-bubble ${isUser ? 'chat-bubble-user' : 'chat-bubble-character'}`}>
        {isCharacter && (
          <span className="bubble-name">{characterName}</span>
        )}
        <p className="bubble-content">{message.content}</p>
        {message.created_at && (
          <span className="bubble-time">
            {new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>
 
      {isUser && (
        <div className="bubble-avatar user-bubble-avatar">
          <div className="avatar-placeholder avatar-sm" style={{ background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)', fontSize: '0.7rem' }}>
            U
          </div>
        </div>
      )}
    </div>
  )
}
 
export function TypingIndicator({ characterName, characterAvatar }) {
  const avatar = avatarSrc(characterAvatar)
  return (
    <div className="chat-bubble-wrap assistant-wrap animate-fade-in">
      <div className="bubble-avatar">
        {avatar
          ? <img src={avatar} alt={characterName} className="avatar avatar-sm" />
          : <div className="avatar-placeholder avatar-sm" style={{ fontSize: '0.7rem' }}>
              {characterName?.[0]?.toUpperCase() || '?'}
            </div>
        }
      </div>
      <div className="chat-bubble chat-bubble-assistant typing-bubble">
        <span className="bubble-name">{characterName}</span>
        <div className="typing-dots">
          <span></span><span></span><span></span>
        </div>
      </div>
    </div>
  )
}
