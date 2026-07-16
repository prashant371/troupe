import { Router } from "express";
import db from "../db.js";
import { requireAuth } from "../middleware/auth.js";
 
const router = Router();
 
// GET /api/scenes?characterId=123
router.get("/", (req, res) => {
  const { characterId } = req.query;
  if (!characterId) return res.status(400).json({ error: "characterId is required." });
  const rows = db
    .prepare("SELECT * FROM scenes WHERE character_id = ? ORDER BY created_at DESC")
    .all(characterId);
  res.json({ scenes: rows });
});
 
router.post("/", requireAuth, (req, res) => {
  const { characterId, title, description } = req.body;
  if (!characterId || !title || !description) {
    return res.status(400).json({ error: "characterId, title, and description are required." });
  }
 
  const character = db.prepare("SELECT * FROM characters WHERE id = ?").get(characterId);
  if (!character) return res.status(404).json({ error: "Character not found." });
  if (character.owner_id !== req.user.id) {
    return res.status(403).json({ error: "You can only add scenes to your own characters." });
  }
 
  const result = db
    .prepare(
      "INSERT INTO scenes (character_id, owner_id, title, description) VALUES (?, ?, ?, ?)"
    )
    .run(characterId, req.user.id, title, description);
 
  const scene = db.prepare("SELECT * FROM scenes WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json({ scene });
});
 
router.delete("/:id", requireAuth, (req, res) => {
  const scene = db.prepare("SELECT * FROM scenes WHERE id = ?").get(req.params.id);
  if (!scene) return res.status(404).json({ error: "Scene not found." });
  if (scene.owner_id !== req.user.id) {
    return res.status(403).json({ error: "You can only delete scenes you created." });
  }
  db.prepare("DELETE FROM scenes WHERE id = ?").run(scene.id);
  res.status(204).end();
});
 
export default router;
