import { Router } from "express";
import pool from "../db.js";
import { requireAuth, optionalAuth } from "../middleware/auth.js";
import { upload } from "../utils/upload.js";

const router = Router();

// GET /api/characters?mine=1&search=text
router.get("/", optionalAuth, async (req, res) => {
  const { mine, search } = req.query;

  try {
    if (mine) {
      if (!req.user) return res.status(401).json({ error: "You need to log in to do that." });
      const result = await pool.query(
        "SELECT * FROM characters WHERE owner_id = $1 ORDER BY created_at DESC",
        [req.user.id]
      );
      return res.json({ characters: result.rows });
    }

    let query =
      "SELECT characters.*, users.username AS owner_name FROM characters " +
      "JOIN users ON users.id = characters.owner_id WHERE visibility = 'public'";
    const params = [];
    let idx = 1;

    if (search) {
      query += ` AND (characters.name ILIKE $${idx} OR characters.tagline ILIKE $${idx} OR characters.tags ILIKE $${idx})`;
      params.push(`%${search}%`);
      idx++;
    }
    query += " ORDER BY characters.created_at DESC LIMIT 100";

    const result = await pool.query(query, params);
    res.json({ characters: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch characters." });
  }
});

router.get("/:id", optionalAuth, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM characters WHERE id = $1", [req.params.id]);
    const character = result.rows[0];
    if (!character) return res.status(404).json({ error: "Character not found." });

    const isOwner = req.user && req.user.id === character.owner_id;
    if (character.visibility === "private" && !isOwner) {
      return res.status(403).json({ error: "This character is private." });
    }

    res.json({ character, isOwner: !!isOwner });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch character." });
  }
});

router.post("/", requireAuth, upload.single("avatar"), async (req, res) => {
  const { name, tagline, description, greeting, example_dialogue, visibility, tags } = req.body;

  if (!name || !description) {
    return res.status(400).json({ error: "A name and description are required." });
  }

  const avatarUrl = req.file ? `/uploads/${req.file.filename}` : "";

  try {
    const result = await pool.query(
      `INSERT INTO characters
        (owner_id, name, tagline, description, greeting, example_dialogue, avatar_url, visibility, tags)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [
        req.user.id,
        name,
        tagline || "",
        description,
        greeting || "",
        example_dialogue || "",
        avatarUrl,
        visibility === "private" ? "private" : "public",
        tags || "",
      ]
    );
    res.status(201).json({ character: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create character." });
  }
});

router.put("/:id", requireAuth, upload.single("avatar"), async (req, res) => {
  try {
    const charResult = await pool.query("SELECT * FROM characters WHERE id = $1", [req.params.id]);
    const character = charResult.rows[0];
    if (!character) return res.status(404).json({ error: "Character not found." });
    if (character.owner_id !== req.user.id) {
      return res.status(403).json({ error: "You can only edit your own characters." });
    }

    const { name, tagline, description, greeting, example_dialogue, visibility, tags } = req.body;
    const avatarUrl = req.file ? `/uploads/${req.file.filename}` : character.avatar_url;

    const result = await pool.query(
      `UPDATE characters SET name = $1, tagline = $2, description = $3, greeting = $4,
        example_dialogue = $5, avatar_url = $6, visibility = $7, tags = $8 WHERE id = $9 RETURNING *`,
      [
        name || character.name,
        tagline ?? character.tagline,
        description || character.description,
        greeting ?? character.greeting,
        example_dialogue ?? character.example_dialogue,
        avatarUrl,
        visibility === "private" ? "private" : "public",
        tags ?? character.tags,
        character.id,
      ]
    );
    res.json({ character: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update character." });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM characters WHERE id = $1", [req.params.id]);
    const character = result.rows[0];
    if (!character) return res.status(404).json({ error: "Character not found." });
    if (character.owner_id !== req.user.id) {
      return res.status(403).json({ error: "You can only delete your own characters." });
    }
    await pool.query("DELETE FROM characters WHERE id = $1", [character.id]);
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete character." });
  }
});

export default router;
