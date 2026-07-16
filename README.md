# Troupe 🎭

A full-featured character chat platform built with React, Express, SQLite, and the Google Gemini API. Create characters with unique personalities, build personas for yourself, set the scene, and chat!

## Stack

- **Frontend**: React + Vite + React Router + Axios
- **Backend**: Node.js + Express + better-sqlite3 + JWT Auth + Multer
- **AI**: Google Gemini API (`@google/genai`)

## Development

### Prerequisites
- Node.js 18+
- A free [Gemini API Key](https://aistudio.google.com/apikey)

### Setup Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env and set your GEMINI_API_KEY
npm run dev
```

### Setup Frontend
```bash
cd frontend
npm install
# Create frontend/.env with:
# VITE_API_URL=http://localhost:5000
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

## Deployment

- **Frontend** → [Netlify](https://netlify.com)
- **Backend** → [Render.com](https://render.com) (free tier, supports Node.js + persistent disk)

See [deployment guide](./DEPLOY.md) for step-by-step instructions.
