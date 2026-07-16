import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import client, { avatarSrc } from '../api/client'
import { useAuth } from '../context/AuthContext'
import CharacterCard from '../components/CharacterCard'
import './Home.css'
 
const SORT_OPTIONS = [
  { value: 'recent', label: 'Recently Created' },
  { value: 'name', label: 'Name A–Z' },
]
 
export default function Home() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [characters, setCharacters] = useState([])
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('recent')
  const [loading, setLoading] = useState(true)
 
  // Fetch public characters from Express backend
  useEffect(() => {
    setLoading(true)
    client.get(`/characters?search=${search}`)
      .then(res => {
        setCharacters(res.data.characters)
      })
      .catch(err => {
        console.error("Error fetching characters:", err)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [search])
 
  const sortedCharacters = useMemo(() => {
    let list = [...characters]
    if (sort === 'recent') {
      list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    } else if (sort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name))
    }
    return list
  }, [characters, sort])
 
  return (
    <div className="page-wrapper">
      <div className="container">
 
        {/* Hero */}
        <section className="home-hero animate-fade-in">
          <div className="home-hero-badge badge badge-purple">✦ Powered by Gemini AI</div>
          <h1 className="home-hero-title">
            Create & Chat with<br />
            <span className="gradient-text">AI Characters</span>
          </h1>
          <p className="home-hero-sub">
            Build your own characters, set scenes, define personas — then have immersive AI conversations with server-side database memory.
          </p>
          <div className="home-hero-actions">
            <button
              id="hero-create-btn"
              className="btn btn-primary btn-lg"
              onClick={() => navigate('/create-character')}
            >
              ✦ Create Character
            </button>
            {!isAuthenticated && (
              <button
                id="hero-login-btn"
                className="btn btn-secondary btn-lg"
                onClick={() => navigate('/login')}
              >
                Sign In
              </button>
            )}
          </div>
        </section>
 
        {/* Filter Bar */}
        <div className="home-filter-bar animate-fade-in">
          <input
            id="search-input"
            type="text"
            className="input home-search"
            placeholder="🔍  Search characters..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select
            id="sort-select"
            className="select home-sort"
            value={sort}
            onChange={e => setSort(e.target.value)}
          >
            {SORT_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
 
        {/* Characters Grid */}
        {loading ? (
          <div className="page-loading">Loading characters…</div>
        ) : sortedCharacters.length === 0 ? (
          <div className="empty-state home-empty animate-fade-in">
            <div className="empty-icon">🎭</div>
            <h3>No characters found</h3>
            <p>Create your first AI character and start an immersive conversation!</p>
            <button className="btn btn-primary" onClick={() => navigate('/create-character')}>
              ✦ Create First Character
            </button>
          </div>
        ) : (
          <div className="characters-grid">
            {sortedCharacters.map(char => (
              <CharacterCard key={char.id} character={char} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
