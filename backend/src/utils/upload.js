import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { v4 as uuidv4 } from "uuid";
 
const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Use persistent disk in production (Render), local folder in dev.
const uploadsDir = process.env.NODE_ENV === "production"
  ? "/data/uploads"
  : path.join(__dirname, "..", "..", "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

 
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".png";
    cb(null, `${uuidv4()}${ext}`);
  },
});
 
const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
 
export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) {
      const err = new Error("Avatar must be a PNG, JPEG, WEBP, or GIF image.");
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});
