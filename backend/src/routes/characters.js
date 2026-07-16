import { Router } from "express";
import db from "../db.js";
import { requireAuth, optionalAuth } from "../middleware/auth.js";
import { upload } from "../utils/upload.js";
 
const router = Router();
 
// GET /api/characters?mine=1&search=text
router.get("/", optionalAuth, (req, res) => {
  const { mine, search } = req.query;
 
  if (mine) {
    if (!req.user) return res.status(401).json({ error: "You need to log in to do that." });
    const rows = db
      .prepare("SELECT * FROM characters WHERE owner_id = ? ORDER BY created_at DESC")
      .all(req.user.id);
    return res.json({ characters: rows });
  }
 
  let query = "SELECT characters.*, users.username AS owner_name FROM characters " +
    "JOIN users ON users.id = characters.owner_id WHERE visibility = 'public'";
  const params = [];
  if (search) {
    query += " AND (characters.name LIKE ? OR characters.tagline LIKE ? OR characters.tags LIKE ?)";
    const term = `%${search}%`;
    params.push(term, term, term);
  }
  query += " ORDER BY characters.created_at DESC LIMIT 100";
 
  const rows = db.prepare(query).all(...params);
  res.json({ characters: rows });
});
 
router.get("/:id", optionalAuth, (req, res) => {
  const character = db.prepare("SELECT * FROM characters WHERE id = ?").get(req.params.id);
  if (!character) return res.status(404).json({ error: "Character not found." });
 
  const isOwner = req.user && req.user.id === character.owner_id;
  if (character.visibility === "private" && !isOwner) {
    return res.status(403).json({ error: "This character is private." });
  }
 
  res.json({ character, isOwner: !!isOwner });
});
 
router.post("/", requireAuth, upload.single("avatar"), (req, res) => {
  const { name, tagline, description, greeting, example_dialogue, visibility, tags } = req.body;
 
  if (!name || !description) {
    return res.status(400).json({ error: "A name and description are required." });
  }
 
  const avatarUrl = req.file ? `/uploads/${req.file.filename}` : "";
 
  const result = db
    .prepare(
      `INSERT INTO characters
        (owner_id, name, tagline, description, greeting, example_dialogue, avatar_url, visibility, tags)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user.id,
      name,
      tagline || "",
      description,
      greeting || "",
      example_dialogue || "",
      avatarUrl,
      visibility === "private" ? "private" : "public",
      tags || ""
    );
 
  const character = db.prepare("SELECT * FROM characters WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json({ character });
});
 
router.put("/:id", requireAuth, upload.single("avatar"), (req, res) => {
  const character = db.prepare("SELECT * FROM characters WHERE id = ?").get(req.params.id);
  if (!character) return res.status(404).json({ error: "Character not found." });
  if (character.owner_id !== req.user.id) {
    return res.status(403).json({ error: "You can only edit your own characters." });
  }
 
  const { name, tagline, description, greeting, example_dialogue, visibility, tags } = req.body;
  const avatarUrl = req.file ? `/uploads/${req.file.filename}` : character.avatar_url;
 
  db.prepare(
    `UPDATE characters SET name = ?, tagline = ?, description = ?, greeting = ?,
      example_dialogue = ?, avatar_url = ?, visibility = ?, tags = ? WHERE id = ?`
  ).run(
    name || character.name,
    tagline ?? character.tagline,
    description || character.description,
    greeting ?? character.greeting,
    example_dialogue ?? character.example_dialogue,
    avatarUrl,
    visibility === "private" ? "private" : "public",
    tags ?? character.tags,
    character.id
  );
 
  const updated = db.prepare("SELECT * FROM characters WHERE id = ?").get(character.id);
  res.json({ character: updated });
});
 
router.delete("/:id", requireAuth, (req, res) => {
  const character = db.prepare("SELECT * FROM characters WHERE id = ?").get(req.params.id);
  if (!character) return res.status(404).json({ error: "Character not found." });
  if (character.owner_id !== req.user.id) {
    return res.status(403).json({ error: "You can only delete your own characters." });
  }
  db.prepare("DELETE FROM characters WHERE id = ?").run(character.id);
  res.status(204).end();
});
 
export default router;
