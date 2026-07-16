import { create } from 'zustand'

// ─── Helpers ────────────────────────────────────────────────
const generateId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

const loadFromStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch { return fallback }
}

const saveToStorage = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch {}
}

// ─── Store ───────────────────────────────────────────────────
const useStore = create((set, get) => ({

  // ── Settings ──
  settings: (() => {
    const s = loadFromStorage('cv_settings', { geminiApiKey: '', defaultModel: 'gemini-1.5-flash' })
    if (s.defaultModel === 'gemini-1.5-flash-latest' || s.defaultModel === 'gemini-2.0-flash') {
      s.defaultModel = 'gemini-1.5-flash'
    }
    return s
  })(),
  updateSettings: (patch) => {
    const next = { ...get().settings, ...patch }
    set({ settings: next })
    saveToStorage('cv_settings', next)
  },

  // ── Characters ──
  characters: loadFromStorage('cv_characters', []),
  addCharacter: (char) => {
    const next = [...get().characters, { ...char, id: generateId(), createdAt: Date.now() }]
    set({ characters: next })
    saveToStorage('cv_characters', next)
  },
  updateCharacter: (id, patch) => {
    const next = get().characters.map(c => c.id === id ? { ...c, ...patch } : c)
    set({ characters: next })
    saveToStorage('cv_characters', next)
  },
  deleteCharacter: (id) => {
    const next = get().characters.filter(c => c.id !== id)
    set({ characters: next })
    saveToStorage('cv_characters', next)
    // cleanup chats & memories
    const chats = { ...get().chats }
    const memories = { ...get().memories }
    delete chats[id]
    delete memories[id]
    set({ chats, memories })
    saveToStorage('cv_chats', chats)
    saveToStorage('cv_memories', memories)
  },

  // ── Scenes ──
  scenes: loadFromStorage('cv_scenes', []),
  addScene: (scene) => {
    const next = [...get().scenes, { ...scene, id: generateId(), createdAt: Date.now() }]
    set({ scenes: next })
    saveToStorage('cv_scenes', next)
  },
  updateScene: (id, patch) => {
    const next = get().scenes.map(s => s.id === id ? { ...s, ...patch } : s)
    set({ scenes: next })
    saveToStorage('cv_scenes', next)
  },
  deleteScene: (id) => {
    const next = get().scenes.filter(s => s.id !== id)
    set({ scenes: next })
    saveToStorage('cv_scenes', next)
  },

  // ── Personas ──
  personas: loadFromStorage('cv_personas', []),
  activePersonaId: loadFromStorage('cv_activePersona', null),
  addPersona: (persona) => {
    const next = [...get().personas, { ...persona, id: generateId(), createdAt: Date.now() }]
    set({ personas: next })
    saveToStorage('cv_personas', next)
  },
  updatePersona: (id, patch) => {
    const next = get().personas.map(p => p.id === id ? { ...p, ...patch } : p)
    set({ personas: next })
    saveToStorage('cv_personas', next)
  },
  deletePersona: (id) => {
    const next = get().personas.filter(p => p.id !== id)
    set({ personas: next })
    saveToStorage('cv_personas', next)
    if (get().activePersonaId === id) {
      set({ activePersonaId: null })
      saveToStorage('cv_activePersona', null)
    }
  },
  setActivePersona: (id) => {
    set({ activePersonaId: id })
    saveToStorage('cv_activePersona', id)
  },

  // ── Chats ── { [characterId]: [ {id, role, content, timestamp} ] }
  chats: loadFromStorage('cv_chats', {}),
  addMessage: (characterId, message) => {
    const prev = get().chats[characterId] || []
    const next = { ...get().chats, [characterId]: [...prev, { ...message, id: generateId(), timestamp: Date.now() }] }
    set({ chats: next })
    saveToStorage('cv_chats', next)
  },
  updateLastMessage: (characterId, content) => {
    const msgs = [...(get().chats[characterId] || [])]
    if (msgs.length > 0) {
      msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content }
    }
    const next = { ...get().chats, [characterId]: msgs }
    set({ chats: next })
    saveToStorage('cv_chats', next)
  },
  clearChat: (characterId) => {
    const next = { ...get().chats, [characterId]: [] }
    set({ chats: next })
    saveToStorage('cv_chats', next)
  },
  deleteLastMessage: (characterId) => {
    const prev = get().chats[characterId] || []
    const next = { ...get().chats, [characterId]: prev.slice(0, -1) }
    set({ chats: next })
    saveToStorage('cv_chats', next)
  },

  // ── Memories ── { [characterId]: [ {id, content, timestamp} ] }
  memories: loadFromStorage('cv_memories', {}),
  addMemory: (characterId, content) => {
    const prev = get().memories[characterId] || []
    const mem = { id: generateId(), content, timestamp: Date.now() }
    const next = { ...get().memories, [characterId]: [...prev, mem] }
    set({ memories: next })
    saveToStorage('cv_memories', next)
  },
  deleteMemory: (characterId, memoryId) => {
    const prev = get().memories[characterId] || []
    const next = { ...get().memories, [characterId]: prev.filter(m => m.id !== memoryId) }
    set({ memories: next })
    saveToStorage('cv_memories', next)
  },
  clearMemories: (characterId) => {
    const next = { ...get().memories, [characterId]: [] }
    set({ memories: next })
    saveToStorage('cv_memories', next)
  },
}))

export default useStore
export { generateId }
