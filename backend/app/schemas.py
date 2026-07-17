from pydantic import BaseModel, EmailStr
from datetime import datetime, date
from typing import Optional, List, Dict, Any
from enum import Enum

# Use UPPERCASE values matching the database
class InteractionType(str, Enum):
    PHONE = "PHONE"
    EMAIL = "EMAIL"
    MEETING = "MEETING"
    OTHER = "OTHER"

# HCP Schemas
class HCPBase(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: Optional[str] = None
    specialty: Optional[str] = None
    hospital: Optional[str] = None
    address: Optional[str] = None

class HCPCreate(HCPBase):
    pass

class HCPResponse(HCPBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# Interaction Schemas
class InteractionBase(BaseModel):
    hcp_id: int
    interaction_type: InteractionType
    notes: Optional[str] = None
    sentiment_score: Optional[float] = None
    key_topics: Optional[List[str]] = None
    action_items: Optional[List[str]] = None
    follow_up_date: Optional[date] = None

class InteractionCreate(InteractionBase):
    pass

class InteractionResponse(InteractionBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# Chat Schemas
class ChatMessage(BaseModel):
    role: str
    content: str

class ChatSessionCreate(BaseModel):
    hcp_id: Optional[int] = None
    session_id: str

class ChatSessionResponse(BaseModel):
    id: int
    hcp_id: Optional[int] = None
    session_id: str
    messages: List[ChatMessage]
    created_at: datetime
    updated_at: Optional[datetime] = None

class ChatRequest(BaseModel):
    message: str
    session_id: str
    hcp_id: Optional[int] = None

class ChatResponse(BaseModel):
    response: str
    session_id: str
    sentiment_score: Optional[float] = None
    key_topics: Optional[List[str]] = None
    action_items: Optional[List[str]] = None
    follow_up_date: Optional[date] = None