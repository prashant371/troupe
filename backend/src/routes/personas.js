import { Router } from "express";
import db from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { upload } from "../utils/upload.js";
 
const router = Router();
 
router.get("/", requireAuth, (req, res) => {
  const rows = db
    .prepare("SELECT * FROM personas WHERE owner_id = ? ORDER BY is_default DESC, created_at DESC")
    .all(req.user.id);
  res.json({ personas: rows });
});
 
router.post("/", requireAuth, upload.single("avatar"), (req, res) => {
  const { name, description, is_default } = req.body;
  if (!name) return res.status(400).json({ error: "A name is required." });
 
  const avatarUrl = req.file ? `/uploads/${req.file.filename}` : "";
 
  if (is_default === "true" || is_default === true) {
    db.prepare("UPDATE personas SET is_default = 0 WHERE owner_id = ?").run(req.user.id);
  }
 
  const result = db
    .prepare(
      `INSERT INTO personas (owner_id, name, description, avatar_url, is_default)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(req.user.id, name, description || "", avatarUrl, is_default ? 1 : 0);
 
  const persona = db.prepare("SELECT * FROM personas WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json({ persona });
});
 
router.put("/:id", requireAuth, upload.single("avatar"), (req, res) => {
  const persona = db.prepare("SELECT * FROM personas WHERE id = ?").get(req.params.id);
  if (!persona) return res.status(404).json({ error: "Persona not found." });
  if (persona.owner_id !== req.user.id) {
    return res.status(403).json({ error: "You can only edit your own personas." });
  }
 
  const { name, description, is_default } = req.body;
  const avatarUrl = req.file ? `/uploads/${req.file.filename}` : persona.avatar_url;
 
  if (is_default === "true" || is_default === true) {
    db.prepare("UPDATE personas SET is_default = 0 WHERE owner_id = ?").run(req.user.id);
  }
 
  db.prepare(
    "UPDATE personas SET name = ?, description = ?, avatar_url = ?, is_default = ? WHERE id = ?"
  ).run(
    name || persona.name,
    description ?? persona.description,
    avatarUrl,
    is_default ? 1 : persona.is_default,
    persona.id
  );
 
  const updated = db.prepare("SELECT * FROM personas WHERE id = ?").get(persona.id);
  res.json({ persona: updated });
});
 
router.delete("/:id", requireAuth, (req, res) => {
  const persona = db.prepare("SELECT * FROM personas WHERE id = ?").get(req.params.id);
  if (!persona) return res.status(404).json({ error: "Persona not found." });
  if (persona.owner_id !== req.user.id) {
    return res.status(403).json({ error: "You can only delete your own personas." });
  }
  db.prepare("DELETE FROM personas WHERE id = ?").run(persona.id);
  res.status(204).end();
});
 
export default router;
