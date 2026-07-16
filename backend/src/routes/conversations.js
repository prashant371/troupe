import { Router } from "express";
import db from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { generateCharacterReply } from "../utils/geminiClient.js";
import { buildSystemPrompt } from "../utils/promptBuilder.js";
 
const router = Router();
 
function loadConversation(id, userId) {
  const conversation = db.prepare("SELECT * FROM conversations WHERE id = ?").get(id);
  if (!conversation || conversation.user_id !== userId) return null;
  return conversation;
}
 
// GET /api/conversations - list mine, most recently updated first
router.get("/", requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT conversations.*, characters.name AS character_name, characters.avatar_url AS character_avatar
       FROM conversations
       JOIN characters ON characters.id = conversations.character_id
       WHERE conversations.user_id = ?
       ORDER BY conversations.updated_at DESC`
    )
    .all(req.user.id);
  res.json({ conversations: rows });
});
 
// POST /api/conversations - start a new conversation with a character
router.post("/", requireAuth, (req, res) => {
  const { characterId, personaId, sceneId } = req.body;
  const character = db.prepare("SELECT * FROM characters WHERE id = ?").get(characterId);
  if (!character) return res.status(404).json({ error: "Character not found." });
  if (character.visibility === "private" && character.owner_id !== req.user.id) {
    return res.status(403).json({ error: "This character is private." });
  }
 
  const result = db
    .prepare(
      "INSERT INTO conversations (user_id, character_id, persona_id, scene_id) VALUES (?, ?, ?, ?)"
    )
    .run(req.user.id, characterId, personaId || null, sceneId || null);
 
  const conversation = db.prepare("SELECT * FROM conversations WHERE id = ?").get(result.lastInsertRowid);
 
  if (character.greeting && character.greeting.trim()) {
    db.prepare("INSERT INTO messages (conversation_id, role, content) VALUES (?, 'character', ?)").run(
      conversation.id,
      character.greeting
    );
  }
 
  const messages = db
    .prepare("SELECT * FROM messages WHERE conversation_id = ? ORDER BY id ASC")
    .all(conversation.id);
 
  res.status(201).json({ conversation: withContext(conversation), messages });
});
 
function withContext(conversation) {
  const character = db
    .prepare("SELECT id, name, avatar_url FROM characters WHERE id = ?")
    .get(conversation.character_id);
  const persona = conversation.persona_id
    ? db.prepare("SELECT id, name, avatar_url FROM personas WHERE id = ?").get(conversation.persona_id)
    : null;
  const scene = conversation.scene_id
    ? db.prepare("SELECT id, title FROM scenes WHERE id = ?").get(conversation.scene_id)
    : null;
  return { ...conversation, character, persona, scene };
}
 
router.get("/:id/messages", requireAuth, (req, res) => {
  const conversation = loadConversation(req.params.id, req.user.id);
  if (!conversation) return res.status(404).json({ error: "Conversation not found." });
 
  const messages = db
    .prepare("SELECT * FROM messages WHERE conversation_id = ? ORDER BY id ASC")
    .all(conversation.id);
  res.json({ conversation: withContext(conversation), messages });
});
 
// POST /api/conversations/:id/messages - send a message and get the character's reply
router.post("/:id/messages", requireAuth, async (req, res) => {
  const conversation = loadConversation(req.params.id, req.user.id);
  if (!conversation) return res.status(404).json({ error: "Conversation not found." });
 
  const { content } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ error: "Message can't be empty." });
  }
 
  const character = db.prepare("SELECT * FROM characters WHERE id = ?").get(conversation.character_id);
  const persona = conversation.persona_id
    ? db.prepare("SELECT * FROM personas WHERE id = ?").get(conversation.persona_id)
    : null;
  const scene = conversation.scene_id
    ? db.prepare("SELECT id, title, description FROM scenes WHERE id = ?").get(conversation.scene_id)
    : null;
 
  db.prepare("INSERT INTO messages (conversation_id, role, content) VALUES (?, 'user', ?)").run(
    conversation.id,
    content.trim()
  );
 
  let history = db
    .prepare("SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY id ASC")
    .all(conversation.id);
 
  // Chat APIs expect conversation history to start with role 'user'. If this
  // conversation opened with an auto-inserted character greeting, drop everything
  // before the user's first message — the greeting is still passed via the system
  // prompt below so the character doesn't lose that context.
  const firstUserIndex = history.findIndex((m) => m.role === "user");
  if (firstUserIndex > 0) history = history.slice(firstUserIndex);
 
  try {
    const systemPrompt = buildSystemPrompt({ character, persona, scene });
    const reply = await generateCharacterReply(systemPrompt, history);
 
    db.prepare("INSERT INTO messages (conversation_id, role, content) VALUES (?, 'character', ?)").run(
      conversation.id,
      reply
    );
    db.prepare("UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(conversation.id);
 
    const messages = db
      .prepare("SELECT * FROM messages WHERE conversation_id = ? ORDER BY id ASC")
      .all(conversation.id);
    res.json({ messages });
  } catch (err) {
    // Log everything server-side, including whatever Gemini sent back.
    console.error("Gemini API error:", err);
 
    const detail = err?.message || "Unknown error";
    res.status(502).json({
      error: `The character couldn't respond right now (${detail}).`,
    });
  }
});
router.delete("/:id", requireAuth, (req, res) => {
const conversation = loadConversation(req.params.id, req.user.id);
if (!conversation) return res.status(404).json({ error: "Conversation not found." });
db.prepare("DELETE FROM conversations WHERE id = ?").run(conversation.id);
res.status(204).end();
});
export default router;
