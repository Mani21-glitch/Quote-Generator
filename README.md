# Aura Quotes - Random Quote Generator & History Tracker

A premium, single-page application built with FastAPI and SQLite that fetches random quotes from an external API (ZenQuotes), displays them with rich glassmorphism UI styling, and logs all fetches in a database history.

## Features
- **Modern Responsive Design:** Custom glassmorphism components with smooth animations and dynamic color glow.
- **Robust External API Integration:** Hits ZenQuotes API directly from the backend to prevent CORS issues, with automatic local curated quote fallbacks if rate limits or offline conditions occur.
- **SQLite History:** All fetched quotes are persistent.
- **Interactive Controls:**
  - Copy quote to clipboard with instant toast notifications.
  - Share quotes to Twitter/X with single-click pre-filled templates.
  - Mark quotes as favorites.
  - Delete quotes from history database with layout collapse animations.
  - Instant client-side search/filter on history items.
  - Tab views for separating all history from favorites.
  - Date and relative time display (e.g. "Just now", "5 mins ago").

---

## How to Run Locally

### 1. Start the Server
Run the FastAPI app using Uvicorn:
```bash
uvicorn backend.main:app --reload
```

### 2. View in Browser
Open [http://127.0.0.1:8000](http://127.0.0.1:8000) in your web browser.

---

## Technical Stack
- **Backend:** Python (FastAPI, SQLAlchemy, SQLite, Uvicorn)
- **Frontend:** Pure HTML5, Vanilla CSS3 (custom animations, HSL glow background, flexbox/grid layout), Vanilla JS (standard Fetch API, asynchronous flow)
