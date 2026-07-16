import { Router } from "express";
import pool from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { generateCharacterReply } from "../utils/geminiClient.js";
import { buildSystemPrompt } from "../utils/promptBuilder.js";

const router = Router();

async function loadConversation(id, userId) {
  const result = await pool.query("SELECT * FROM conversations WHERE id = $1", [id]);
  const conversation = result.rows[0];
  if (!conversation || conversation.user_id !== userId) return null;
  return conversation;
}

async function withContext(conversation) {
  const charResult = await pool.query(
    "SELECT id, name, avatar_url FROM characters WHERE id = $1",
    [conversation.character_id]
  );
  const character = charResult.rows[0];

  const persona = conversation.persona_id
    ? (await pool.query("SELECT id, name, avatar_url FROM personas WHERE id = $1", [conversation.persona_id])).rows[0]
    : null;

  const scene = conversation.scene_id
    ? (await pool.query("SELECT id, title FROM scenes WHERE id = $1", [conversation.scene_id])).rows[0]
    : null;

  return { ...conversation, character, persona, scene };
}

// GET /api/conversations - list mine, most recently updated first
router.get("/", requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT conversations.*, characters.name AS character_name, characters.avatar_url AS character_avatar
       FROM conversations
       JOIN characters ON characters.id = conversations.character_id
       WHERE conversations.user_id = $1
       ORDER BY conversations.updated_at DESC`,
      [req.user.id]
    );
    res.json({ conversations: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch conversations." });
  }
});

// POST /api/conversations - start a new conversation with a character
router.post("/", requireAuth, async (req, res) => {
  const { characterId, personaId, sceneId } = req.body;

  try {
    const charResult = await pool.query("SELECT * FROM characters WHERE id = $1", [characterId]);
    const character = charResult.rows[0];
    if (!character) return res.status(404).json({ error: "Character not found." });
    if (character.visibility === "private" && character.owner_id !== req.user.id) {
      return res.status(403).json({ error: "This character is private." });
    }

    const convResult = await pool.query(
      "INSERT INTO conversations (user_id, character_id, persona_id, scene_id) VALUES ($1, $2, $3, $4) RETURNING *",
      [req.user.id, characterId, personaId || null, sceneId || null]
    );
    const conversation = convResult.rows[0];

    if (character.greeting && character.greeting.trim()) {
      await pool.query(
        "INSERT INTO messages (conversation_id, role, content) VALUES ($1, 'character', $2)",
        [conversation.id, character.greeting]
      );
    }

    const messagesResult = await pool.query(
      "SELECT * FROM messages WHERE conversation_id = $1 ORDER BY id ASC",
      [conversation.id]
    );

    res.status(201).json({ conversation: await withContext(conversation), messages: messagesResult.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to start conversation." });
  }
});

router.get("/:id/messages", requireAuth, async (req, res) => {
  try {
    const conversation = await loadConversation(req.params.id, req.user.id);
    if (!conversation) return res.status(404).json({ error: "Conversation not found." });

    const result = await pool.query(
      "SELECT * FROM messages WHERE conversation_id = $1 ORDER BY id ASC",
      [conversation.id]
    );
    res.json({ conversation: await withContext(conversation), messages: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch messages." });
  }
});

// POST /api/conversations/:id/messages - send a message and get the character's reply
router.post("/:id/messages", requireAuth, async (req, res) => {
  try {
    const conversation = await loadConversation(req.params.id, req.user.id);
    if (!conversation) return res.status(404).json({ error: "Conversation not found." });

    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: "Message can't be empty." });
    }

    const charResult = await pool.query("SELECT * FROM characters WHERE id = $1", [conversation.character_id]);
    const character = charResult.rows[0];

    const persona = conversation.persona_id
      ? (await pool.query("SELECT * FROM personas WHERE id = $1", [conversation.persona_id])).rows[0]
      : null;

    const scene = conversation.scene_id
      ? (await pool.query("SELECT id, title, description FROM scenes WHERE id = $1", [conversation.scene_id])).rows[0]
      : null;

    // Save user message
    await pool.query(
      "INSERT INTO messages (conversation_id, role, content) VALUES ($1, 'user', $2)",
      [conversation.id, content.trim()]
    );

    // Build history for Gemini
    let historyResult = await pool.query(
      "SELECT role, content FROM messages WHERE conversation_id = $1 ORDER BY id ASC",
      [conversation.id]
    );
    let history = historyResult.rows;

    // Drop everything before first user message (character greeting handled via system prompt)
    const firstUserIndex = history.findIndex((m) => m.role === "user");
    if (firstUserIndex > 0) history = history.slice(firstUserIndex);

    const systemPrompt = buildSystemPrompt({ character, persona, scene });
    const reply = await generateCharacterReply(systemPrompt, history);

    // Save character reply
    await pool.query(
      "INSERT INTO messages (conversation_id, role, content) VALUES ($1, 'character', $2)",
      [conversation.id, reply]
    );
    await pool.query(
      "UPDATE conversations SET updated_at = NOW() WHERE id = $1",
      [conversation.id]
    );

    const messagesResult = await pool.query(
      "SELECT * FROM messages WHERE conversation_id = $1 ORDER BY id ASC",
      [conversation.id]
    );
    res.json({ messages: messagesResult.rows });
  } catch (err) {
    console.error("Gemini API error:", err);
    const detail = err?.message || "Unknown error";
    res.status(502).json({
      error: `The character couldn't respond right now (${detail}).`,
    });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const conversation = await loadConversation(req.params.id, req.user.id);
    if (!conversation) return res.status(404).json({ error: "Conversation not found." });
    await pool.query("DELETE FROM conversations WHERE id = $1", [conversation.id]);
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete conversation." });
  }
});

export default router;
