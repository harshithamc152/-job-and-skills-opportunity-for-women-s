# Women Skill & Job Hub

A mobile-friendly web app helping women find jobs, training programs, and skill courses.

## Quick Start

### 1. Install dependencies

```bash
# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install
```

### 2. Configure environment

The `.env` file is already created at the root. Change `ADMIN_TOKEN` to a secure value:

```
ADMIN_TOKEN=your-secret-token
PORT=3001
```

### 3. Run the app

Open **two terminals**:

**Terminal 1 — Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend:**
```bash
cd client
npm run dev
```

Then open: **http://localhost:5173**

### Admin Panel

Go to **http://localhost:5173/admin/login** and enter the `ADMIN_TOKEN` value from your `.env` file.

Default token: `changeme`

## Tech Stack

- Frontend: React 18 + Vite + React Router
- Backend: Node.js + Express
- Database: SQLite (via better-sqlite3, auto-created on first run)
- i18n: 6 languages — English, Hindi, Tamil, Telugu, Bengali, Marathi
- WhatsApp: wa.me deep links (no API key needed)
