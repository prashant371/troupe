/**
 * Safe Zustand selector hooks.
 * 
 * The rule: NEVER use `|| []` or `|| {}` inside a useStore() selector —
 * it creates a new reference every render, causing infinite loops.
 * Instead, select the parent collection and derive the slice outside.
 */
import useStore from '../store/useStore'

/** Get a character by id */
export function useCharacter(id) {
  const characters = useStore(s => s.characters)
  return characters.find(c => c.id === id) || null
}

/** Get chat messages for a character — always returns a stable array */
export function useMessages(characterId) {
  const chats = useStore(s => s.chats)
  return chats[characterId] || []
}

/** Get memories for a character — always returns a stable array */
export function useMemories(characterId) {
  const memories = useStore(s => s.memories)
  return memories[characterId] || []
}

/** Get message count for a character */
export function useMessageCount(characterId) {
  const chats = useStore(s => s.chats)
  return (chats[characterId] || []).length
}

/** Get memory count for a character */
export function useMemoryCount(characterId) {
  const memories = useStore(s => s.memories)
  return (memories[characterId] || []).length
}

/** Get the active persona */
export function useActivePersona() {
  const personas = useStore(s => s.personas)
  const activePersonaId = useStore(s => s.activePersonaId)
  return personas.find(p => p.id === activePersonaId) || null
}
