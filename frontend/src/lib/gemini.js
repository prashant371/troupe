// ─── Gemini API Client ──────────────────────────────────────
// Calls the Gemini API with a system prompt and chat history.
// Returns a streaming response via a ReadableStream.

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta'

/**
 * Build a full system prompt by combining character, scene, persona and memories.
 */
export function buildSystemPrompt({ character, scene, persona, memories = [] }) {
  const parts = []

  // Character personality
  parts.push(`You are ${character.name}.`)
  if (character.tagline) parts.push(character.tagline)
  if (character.description) parts.push(`\nBackground:\n${character.description}`)
  if (character.personality) parts.push(`\nPersonality:\n${character.personality}`)

  // Persona (the user's character)
  if (persona) {
    parts.push(`\nThe person you are talking to is ${persona.name}.`)
    if (persona.description) parts.push(persona.description)
  }

  // Scene context
  if (scene) {
    parts.push(`\nCurrent Setting:\n${scene.name} – ${scene.description}`)
    if (scene.mood) parts.push(`Mood/Tone: ${scene.mood}`)
  }

  // Memory injection
  if (memories.length > 0) {
    parts.push(`\nThings you remember about this person:\n${memories.map(m => `- ${m.content}`).join('\n')}`)
  }

  // Behavior instructions
  parts.push(`
Instructions:
- Stay completely in character as ${character.name} at all times.
- Never break character or reveal that you are an AI.
- Respond naturally, with emotions, mannerisms and speech patterns that match your character.
- Keep responses engaging, immersive, and appropriately detailed (not too short, not too long).
- If the user asks about dark or mature themes, handle them thoughtfully and in character.
`)

  return parts.join('\n')
}

/**
 * Send messages to Gemini and get a streaming response.
 * Calls onChunk with each text piece, returns final full text.
 */
export async function streamChat({ apiKey, model = 'gemini-1.5-flash', systemPrompt, history, userMessage, onChunk, retries = 2 }) {
  const url = `${BASE_URL}/models/${model}:streamGenerateContent?key=${apiKey}&alt=sse`

  // Convert our history format to Gemini's format
  const contents = [
    ...history.map(msg => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    })),
    { role: 'user', parts: [{ text: userMessage }] }
  ]

  const body = {
    system_instruction: { parts: [{ text: systemPrompt }] },
    contents,
    generationConfig: {
      temperature: 0.9,
      topP: 0.95,
      maxOutputTokens: 1024,
    },
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
    ]
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    const msg = err?.error?.message || `HTTP ${response.status}`
    
    // Auto-fallback if model is not found or not supported
    if ((response.status === 404 || response.status === 400 || msg.includes('not found') || msg.includes('not supported')) && retries > 0) {
      console.warn(`Model ${model} failed, auto-falling back...`)
      let nextModel = 'gemini-1.5-flash-8b'
      if (model === 'gemini-1.5-flash-8b') nextModel = 'gemini-1.0-pro'
      if (model === 'gemini-1.0-pro') nextModel = 'gemini-pro' // older alias
      
      // If we haven't exhausted our fallback chain
      if (model !== 'gemini-pro') {
        return streamChat({ apiKey, model: nextModel, systemPrompt, history, userMessage, onChunk, retries: retries - 1 })
      }
    }

    // Rate limit — wait and retry
    if (response.status === 429 && retries > 0) {
      const retryAfter = err?.error?.details?.find(d => d.retryDelay)?.retryDelay
      const waitMs = retryAfter ? parseFloat(retryAfter) * 1000 : 8000
      await new Promise(r => setTimeout(r, Math.min(waitMs, 15000)))
      return streamChat({ apiKey, model, systemPrompt, history, userMessage, onChunk, retries: retries - 1 })
    }
    
    throw new Error(`${msg} (Model used: ${model})`)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let fullText = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    const chunk = decoder.decode(value, { stream: true })
    const lines = chunk.split('\n')

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      const data = line.slice(6).trim()
      if (data === '[DONE]') continue
      try {
        const parsed = JSON.parse(data)
        const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text
        if (text) {
          fullText += text
          onChunk?.(fullText)
        }
      } catch { /* ignore parse errors */ }
    }
  }

  return fullText
}

/**
 * Extract memory-worthy facts from a conversation turn using Gemini.
 * Returns an array of strings, or empty array if nothing notable.
 */
export async function extractMemories({ apiKey, model = 'gemini-1.5-flash', userMessage, assistantResponse, existingMemories = [] }) {
  const url = `${BASE_URL}/models/${model}:generateContent?key=${apiKey}`

  const existingList = existingMemories.map(m => `- ${m.content}`).join('\n') || 'None'

  const prompt = `Analyze this conversation excerpt and extract any important facts about the USER (not the AI character) that would be worth remembering for future conversations. Focus on: personal details, preferences, opinions, goals, relationships mentioned, emotions expressed.

User said: "${userMessage}"
AI responded: "${assistantResponse}"

Existing memories about the user:
${existingList}

Return ONLY a JSON array of NEW facts worth remembering (don't repeat existing ones). Each fact should be a short sentence. If nothing new is worth remembering, return an empty array [].

Example: ["User's name is Alex", "User loves fantasy novels", "User is feeling lonely"]

Return only valid JSON, no markdown.`

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 256 }
      })
    })

    if (!response.ok) return []
    const data = await response.json()
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '[]'
    const facts = JSON.parse(text)
    return Array.isArray(facts) ? facts : []
  } catch {
    return []
  }
}
