import json
import urllib.request
import random
from datetime import datetime
from typing import List

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from backend import models, schemas
from backend.database import engine, get_db

# Initialize database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Random Quote Generator & History API")

# Enable CORS (useful for development)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

FALLBACK_QUOTES = [
    {"text": "The only way to do great work is to love what you do.", "author": "Steve Jobs"},
    {"text": "Life is what happens when you're busy making other plans.", "author": "John Lennon"},
    {"text": "The future belongs to those who believe in the beauty of their dreams.", "author": "Eleanor Roosevelt"},
    {"text": "Success is not final, failure is not fatal: it is the courage to continue that counts.", "author": "Winston Churchill"},
    {"text": "It is during our darkest moments that we must focus to see the light.", "author": "Aristotle"},
    {"text": "Do not go where the path may lead, go instead where there is no path and leave a trail.", "author": "Ralph Waldo Emerson"},
    {"text": "You miss 100% of the shots you don't take.", "author": "Wayne Gretzky"},
    {"text": "Whether you think you can or you think you can't, you're right.", "author": "Henry Ford"},
    {"text": "The only limit to our realization of tomorrow will be our doubts of today.", "author": "Franklin D. Roosevelt"},
    {"text": "Creativity is intelligence having fun.", "author": "Albert Einstein"}
]

def fetch_external_quote() -> tuple[str, str]:
    """
    Fetches a random quote from the ZenQuotes API.
    Falls back to a local quote list if the API fails or returns rate limit warnings.
    """
    url = "https://zenquotes.io/api/random"
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
    )
    try:
        with urllib.request.urlopen(req, timeout=5) as response:
            data = json.loads(response.read().decode("utf-8"))
            if isinstance(data, list) and len(data) > 0:
                item = data[0]
                text = item.get("q", "").strip()
                author = item.get("a", "Unknown").strip()
                
                # Check for rate limit or empty response
                if not text or "too many requests" in text.lower():
                    raise ValueError("Rate limited or empty text")
                
                return text, author
    except Exception as e:
        print(f"External API error, using fallback quote. Details: {e}")
    
    # Fallback to local curated list
    fallback = random.choice(FALLBACK_QUOTES)
    return fallback["text"], fallback["author"]

@app.get("/api/quotes/random", response_model=schemas.QuoteResponse)
def get_random_quote(db: Session = Depends(get_db)):
    """
    Fetches a random quote from the external API,
    saves it in the database history, and returns it.
    """
    text, author = fetch_external_quote()
    
    # Save to history
    db_quote = models.QuoteHistory(text=text, author=author)
    db.add(db_quote)
    db.commit()
    db.refresh(db_quote)
    return db_quote

@app.get("/api/quotes/history", response_model=List[schemas.QuoteResponse])
def get_quote_history(db: Session = Depends(get_db)):
    """
    Retrieves the history of fetched quotes, ordered by latest first.
    """
    return db.query(models.QuoteHistory).order_by(models.QuoteHistory.fetched_at.desc()).all()

@app.patch("/api/quotes/history/{quote_id}/favorite", response_model=schemas.QuoteResponse)
def toggle_favorite_quote(quote_id: int, db: Session = Depends(get_db)):
    """
    Toggles the is_favorite state of a quote in the history.
    """
    db_quote = db.query(models.QuoteHistory).filter(models.QuoteHistory.id == quote_id).first()
    if not db_quote:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Quote with ID {quote_id} not found"
        )
    db_quote.is_favorite = not db_quote.is_favorite
    db.commit()
    db.refresh(db_quote)
    return db_quote

@app.delete("/api/quotes/history/{quote_id}")
def delete_quote_from_history(quote_id: int, db: Session = Depends(get_db)):
    """
    Deletes a quote from the history database.
    """
    db_quote = db.query(models.QuoteHistory).filter(models.QuoteHistory.id == quote_id).first()
    if not db_quote:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Quote with ID {quote_id} not found"
        )
    db.delete(db_quote)
    db.commit()
    return {"status": "success", "message": f"Quote with ID {quote_id} has been deleted."}

# Serve frontend files
app.mount("/", StaticFiles(directory="static", html=True), name="static")
