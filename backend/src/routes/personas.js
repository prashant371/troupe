import { Router } from "express";
import pool from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { upload } from "../utils/upload.js";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM personas WHERE owner_id = $1 ORDER BY is_default DESC, created_at DESC",
      [req.user.id]
    );
    res.json({ personas: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch personas." });
  }
});

router.post("/", requireAuth, upload.single("avatar"), async (req, res) => {
  const { name, description, is_default } = req.body;
  if (!name) return res.status(400).json({ error: "A name is required." });

  const avatarUrl = req.file ? `/uploads/${req.file.filename}` : "";
  const makeDefault = is_default === "true" || is_default === true;

  try {
    if (makeDefault) {
      await pool.query("UPDATE personas SET is_default = 0 WHERE owner_id = $1", [req.user.id]);
    }

    const result = await pool.query(
      `INSERT INTO personas (owner_id, name, description, avatar_url, is_default)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.user.id, name, description || "", avatarUrl, makeDefault ? 1 : 0]
    );
    res.status(201).json({ persona: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create persona." });
  }
});

router.put("/:id", requireAuth, upload.single("avatar"), async (req, res) => {
  try {
    const personaResult = await pool.query("SELECT * FROM personas WHERE id = $1", [req.params.id]);
    const persona = personaResult.rows[0];
    if (!persona) return res.status(404).json({ error: "Persona not found." });
    if (persona.owner_id !== req.user.id) {
      return res.status(403).json({ error: "You can only edit your own personas." });
    }

    const { name, description, is_default } = req.body;
    const avatarUrl = req.file ? `/uploads/${req.file.filename}` : persona.avatar_url;
    const makeDefault = is_default === "true" || is_default === true;

    if (makeDefault) {
      await pool.query("UPDATE personas SET is_default = 0 WHERE owner_id = $1", [req.user.id]);
    }

    const result = await pool.query(
      "UPDATE personas SET name = $1, description = $2, avatar_url = $3, is_default = $4 WHERE id = $5 RETURNING *",
      [
        name || persona.name,
        description ?? persona.description,
        avatarUrl,
        makeDefault ? 1 : persona.is_default,
        persona.id,
      ]
    );
    res.json({ persona: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update persona." });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM personas WHERE id = $1", [req.params.id]);
    const persona = result.rows[0];
    if (!persona) return res.status(404).json({ error: "Persona not found." });
    if (persona.owner_id !== req.user.id) {
      return res.status(403).json({ error: "You can only delete your own personas." });
    }
    await pool.query("DELETE FROM personas WHERE id = $1", [persona.id]);
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete persona." });
  }
});

export default router;
