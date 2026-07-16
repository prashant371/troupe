import { Router } from "express";
import pool from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// GET /api/scenes?characterId=123
router.get("/", async (req, res) => {
  const { characterId } = req.query;
  if (!characterId) return res.status(400).json({ error: "characterId is required." });

  try {
    const result = await pool.query(
      "SELECT * FROM scenes WHERE character_id = $1 ORDER BY created_at DESC",
      [characterId]
    );
    res.json({ scenes: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch scenes." });
  }
});

router.post("/", requireAuth, async (req, res) => {
  const { characterId, title, description } = req.body;
  if (!characterId || !title || !description) {
    return res.status(400).json({ error: "characterId, title, and description are required." });
  }

  try {
    const charResult = await pool.query("SELECT * FROM characters WHERE id = $1", [characterId]);
    const character = charResult.rows[0];
    if (!character) return res.status(404).json({ error: "Character not found." });
    if (character.owner_id !== req.user.id) {
      return res.status(403).json({ error: "You can only add scenes to your own characters." });
    }

    const result = await pool.query(
      "INSERT INTO scenes (character_id, owner_id, title, description) VALUES ($1, $2, $3, $4) RETURNING *",
      [characterId, req.user.id, title, description]
    );
    res.status(201).json({ scene: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create scene." });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM scenes WHERE id = $1", [req.params.id]);
    const scene = result.rows[0];
    if (!scene) return res.status(404).json({ error: "Scene not found." });
    if (scene.owner_id !== req.user.id) {
      return res.status(403).json({ error: "You can only delete scenes you created." });
    }
    await pool.query("DELETE FROM scenes WHERE id = $1", [scene.id]);
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete scene." });
  }
});

export default router;
