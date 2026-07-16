import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import client, { avatarSrc } from '../api/client.js'
import ChatBubble, { TypingIndicator } from '../components/ChatBubble.jsx'
import { getInitials } from '../lib/helpers'
import './ChatPage.css'
 
export default function ChatPage() {
  const { id } = useParams() // conversation ID
  const navigate = useNavigate()
 
  const [conversation, setConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
 
  const messagesEndRef = useRef(null)
  const textareaRef = useRef(null)
 
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }
 
  // Fetch messages on mount/id change
  useEffect(() => {
    setLoading(true)
    setError('')
    client
      .get(`/conversations/${id}/messages`)
      .then((res) => {
        setConversation(res.data.conversation)
        setMessages(res.data.messages)
      })
      .catch((err) => {
        setError(err.response?.data?.error || "This conversation couldn't be found.")
      })
      .finally(() => {
        setLoading(false)
      })
  }, [id])
 
  useEffect(() => {
    scrollToBottom()
  }, [messages, sending])
 
  const handleSend = async (e) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || sending) return
 
    setInput('')
    setError('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
 
    // Optimistic local update
    setMessages((m) => [...m, { id: `temp-${Date.now()}`, role: 'user', content: text, created_at: new Date().toISOString() }])
    setSending(true)
 
    try {
      const res = await client.post(`/conversations/${id}/messages`, { content: text })
      setMessages(res.data.messages)
    } catch (err) {
      setError(err.response?.data?.error || "That message didn't send. Try again.")
      // Remove the optimistically added user message on failure so the state is correct
      setMessages((m) => m.filter(msg => !msg.id.toString().startsWith('temp-')))
    } finally {
      setSending(false)
    }
  }
 
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend(e)
    }
  }
 
  const handleDeleteConversation = () => {
    if (window.confirm('Delete this conversation? All chat history will be lost.')) {
      client.delete(`/conversations/${id}`)
        .then(() => {
          navigate('/')
        })
        .catch(err => {
          alert(err.response?.data?.error || 'Failed to delete conversation')
        })
    }
  }
 
  if (loading) return <div className="page-loading">Loading chat…</div>
  if (!conversation) {
    return (
      <div className="page-wrapper">
        <div className="container">
          <div className="empty-state">
            <div className="empty-icon">😕</div>
            <h3>Conversation not found</h3>
            <p>{error}</p>
            <button className="btn btn-primary" onClick={() => navigate('/')}>Go Home</button>
          </div>
        </div>
      </div>
    )
  }
 
  const { character, persona, scene } = conversation
  const avatar = avatarSrc(character.avatar_url)
 
  return (
    <div className="chat-layout">
      {/* Chat Header */}
      <div className="chat-header">
        <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>←</button>
        <div className="chat-header-char">
          {avatar
            ? <img src={avatar} alt={character.name} className="avatar avatar-sm" />
            : <div className="avatar-placeholder avatar-sm" style={{ fontSize: '0.75rem', background: 'var(--accent-gradient)' }}>
                {getInitials(character.name)}
              </div>
          }
          <div>
            <div className="chat-header-name">{character.name}</div>
            {scene && <div className="chat-header-tagline">Scene: {scene.title}</div>}
          </div>
        </div>
 
        <div className="chat-header-actions">
          {persona && (
            <span className="chat-header-persona" style={{ marginRight: '1rem', opacity: 0.8, fontSize: '0.85rem' }}>
              👤 Playing as <strong>{persona.name}</strong>
            </span>
          )}
          <button
            id="clear-chat-btn"
            className="btn btn-ghost btn-sm"
            onClick={handleDeleteConversation}
            title="Delete Conversation"
          >
            🗑 Delete
          </button>
        </div>
      </div>
 
      {/* Chat Body */}
      <div className="chat-body">
        <div className="chat-messages-wrap">
          <div className="chat-messages" id="chat-messages">
 
            {/* Scene banner */}
            {scene && (
              <div className="scene-banner animate-fade-in">
                <span>🌍</span>
                <strong>{scene.title}</strong>
                {scene.description && <span>— {scene.description}</span>}
              </div>
            )}
 
            {messages.map((msg, i) => (
              msg.content ? (
                <ChatBubble
                  key={msg.id || i}
                  message={msg}
                  characterName={character.name}
                  characterAvatar={character.avatar_url}
                />
              ) : null
            ))}
 
            {sending && (
              <TypingIndicator
                characterName={character.name}
                characterAvatar={character.avatar_url}
              />
            )}
 
            <div ref={messagesEndRef} />
          </div>
 
          {/* Error Banner */}
          {error && (
            <div className="chat-error animate-fade-in" style={{ padding: '0.75rem 1rem', background: '#ef444422', borderLeft: '4px solid #ef4444', color: '#ef4444', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>⚠️ {error}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setError('')} style={{ color: '#ef4444' }}>✕</button>
            </div>
          )}
 
          {/* Input Area */}
          <div className="chat-input-area">
            <form className="chat-input-wrap" onSubmit={handleSend}>
              <textarea
                ref={textareaRef}
                id="chat-input"
                className="chat-input"
                placeholder={`Message ${character.name}...`}
                value={input}
                onChange={e => {
                  setInput(e.target.value)
                  e.target.style.height = 'auto'
                  e.target.style.height = Math.min(e.target.scrollHeight, 160) + 'px'
                }}
                onKeyDown={handleKeyDown}
                rows={1}
                disabled={sending}
              />
              <button
                type="submit"
                id="send-btn"
                className={`btn btn-primary btn-sm chat-send-btn ${sending ? 'loading' : ''}`}
                disabled={sending || !input.trim()}
              >
                {sending ? <span className="spinner" /> : '➤'}
              </button>
            </form>
            <div className="chat-input-hint">
              Press Enter to send · Shift+Enter for new line
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
