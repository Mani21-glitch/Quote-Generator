from sqlalchemy import Column, Integer, String, DateTime, Boolean
from datetime import datetime
from backend.database import Base

class QuoteHistory(Base):
    __tablename__ = "quote_history"

    id = Column(Integer, primary_key=True, index=True)
    text = Column(String, nullable=False)
    author = Column(String, default="Unknown")
    fetched_at = Column(DateTime, default=datetime.utcnow)
    is_favorite = Column(Boolean, default=False)
