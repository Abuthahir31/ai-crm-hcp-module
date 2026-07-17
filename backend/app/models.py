from sqlalchemy import Column, Integer, String, Float, Text, DateTime, Enum, JSON, Date, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from .database import Base
import enum

# Database uses UPPERCASE enum values
class InteractionType(str, enum.Enum):
    PHONE = "PHONE"
    EMAIL = "EMAIL"
    MEETING = "MEETING"
    OTHER = "OTHER"

class HCP(Base):
    __tablename__ = "hcps"
    
    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    phone = Column(String(20))
    specialty = Column(String(100))
    hospital = Column(String(255))
    address = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    interactions = relationship("Interaction", back_populates="hcp")
    chat_sessions = relationship("ChatSession", back_populates="hcp")

class Interaction(Base):
    __tablename__ = "interactions"
    
    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id"), nullable=False)
    interaction_type = Column(Enum(InteractionType), nullable=False)
    notes = Column(Text)
    sentiment_score = Column(Float)
    key_topics = Column(JSON)
    action_items = Column(JSON)
    follow_up_date = Column(Date)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    hcp = relationship("HCP", back_populates="interactions")

class ChatSession(Base):
    __tablename__ = "chat_sessions"
    
    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id"))
    session_id = Column(String(255), unique=True, nullable=False)
    messages = Column(JSON)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    hcp = relationship("HCP", back_populates="chat_sessions")