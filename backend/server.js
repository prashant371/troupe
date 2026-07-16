import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
 
import authRoutes from "./src/routes/auth.js";
import characterRoutes from "./src/routes/characters.js";
import personaRoutes from "./src/routes/personas.js";
import sceneRoutes from "./src/routes/scenes.js";
import conversationRoutes from "./src/routes/conversations.js";
 
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
 
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());
const uploadsDir = process.env.NODE_ENV === "production" ? "/data/uploads" : path.join(__dirname, "uploads");
app.use("/uploads", express.static(uploadsDir));

 
app.get("/api/health", (_req, res) => res.json({ ok: true }));
 
app.use("/api/auth", authRoutes);
app.use("/api/characters", characterRoutes);
app.use("/api/personas", personaRoutes);
app.use("/api/scenes", sceneRoutes);
app.use("/api/conversations", conversationRoutes);
 
// Multer and other thrown errors land here
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Something went wrong." });
});
 
app.use((_req, res) => res.status(404).json({ error: "Not found." }));
 
const PORT = process.env.PORT || 5000;
 
if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "your-gemini-key-here") {
  console.warn(
    "\n⚠️ GEMINI_API_KEY is missing or still set to the placeholder value.\n" +
      " Character chat will fail until you set a real key in backend/.env.\n" +
      " Get one free at https://aistudio.google.com/apikey\n"
  );
}
 
app.listen(PORT, () => console.log(`Troupe API listening on http://localhost:${PORT}`));
