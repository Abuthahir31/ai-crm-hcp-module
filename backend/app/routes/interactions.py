from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, date
import json
import re

from ..database import get_db
from ..models import HCP, Interaction, ChatSession, InteractionType
from ..schemas import (
    InteractionCreate, InteractionResponse,
    ChatRequest, ChatResponse,
    ChatSessionCreate, ChatSessionResponse,
    HCPCreate, HCPResponse
)
from ..services.ai_service import ai_service

router = APIRouter(prefix="/api/interactions", tags=["interactions"])

# Type mapping helper - converts lowercase to uppercase for database
def get_interaction_type(value: str) -> InteractionType:
    """Convert string to InteractionType enum"""
    type_map = {
        'phone': InteractionType.PHONE,
        'email': InteractionType.EMAIL,
        'meeting': InteractionType.MEETING,
        'other': InteractionType.OTHER,
        'PHONE': InteractionType.PHONE,
        'EMAIL': InteractionType.EMAIL,
        'MEETING': InteractionType.MEETING,
        'OTHER': InteractionType.OTHER
    }
    return type_map.get(value.lower(), InteractionType.OTHER)

# ============ HCP Routes ============
@router.post("/hcps", response_model=HCPResponse)
async def create_hcp(hcp: HCPCreate, db: Session = Depends(get_db)):
    """Create a new HCP"""
    db_hcp = HCP(**hcp.model_dump())
    db.add(db_hcp)
    db.commit()
    db.refresh(db_hcp)
    return db_hcp

@router.get("/hcps", response_model=List[HCPResponse])
async def get_hcps(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """Get all HCPs"""
    hcps = db.query(HCP).offset(skip).limit(limit).all()
    return hcps

@router.get("/hcps/{hcp_id}", response_model=HCPResponse)
async def get_hcp(hcp_id: int, db: Session = Depends(get_db)):
    """Get HCP by ID"""
    hcp = db.query(HCP).filter(HCP.id == hcp_id).first()
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")
    return hcp

# ============ Interaction Routes ============
@router.post("/", response_model=InteractionResponse)
async def create_interaction(interaction: InteractionCreate, db: Session = Depends(get_db)):
    """Create a new interaction"""
    hcp = db.query(HCP).filter(HCP.id == interaction.hcp_id).first()
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")
    
    # Convert interaction_type to uppercase enum
    interaction_type = get_interaction_type(interaction.interaction_type.value)
    
    # Create interaction with properly converted type
    db_interaction = Interaction(
        hcp_id=interaction.hcp_id,
        interaction_type=interaction_type,
        notes=interaction.notes,
        sentiment_score=interaction.sentiment_score,
        key_topics=interaction.key_topics,
        action_items=interaction.action_items,
        follow_up_date=interaction.follow_up_date
    )
    
    db.add(db_interaction)
    db.commit()
    db.refresh(db_interaction)
    return db_interaction

@router.get("/hcp/{hcp_id}", response_model=List[InteractionResponse])
async def get_hcp_interactions(hcp_id: int, db: Session = Depends(get_db)):
    """Get all interactions for an HCP"""
    interactions = db.query(Interaction).filter(Interaction.hcp_id == hcp_id).all()
    return interactions

# ============ AI Extract Endpoint ============
@router.post("/extract")
async def extract_interaction_data(request: dict):
    """
    Extract structured data from text for frontend auto-fill.
    Expects: {"text": "user input text"}
    """
    try:
        text = request.get("text", "")
        if not text:
            return {"error": "No text provided"}
        
        data = ai_service.extract_interaction_data(text)
        return data
        
    except Exception as e:
        print(f"Error in extract endpoint: {e}")
        return {"error": str(e)}

# ============ Chat Routes ============
@router.post("/chat", response_model=ChatResponse)
async def chat_interaction(chat_request: ChatRequest, db: Session = Depends(get_db)):
    """Handle chat interaction with AI and auto-populate structured data"""
    
    # Get or create chat session
    session = db.query(ChatSession).filter(
        ChatSession.session_id == chat_request.session_id
    ).first()
    
    if not session:
        session = ChatSession(
            session_id=chat_request.session_id,
            hcp_id=chat_request.hcp_id,
            messages=[]
        )
        db.add(session)
        db.commit()
        db.refresh(session)
    
    # Extract structured data using AI
    extracted_data = ai_service.extract_interaction_data(chat_request.message)
    
    # Try to find HCP by name if hcp_id not provided
    hcp_id = chat_request.hcp_id
    if not hcp_id and extracted_data.get("hcp_name"):
        name_parts = extracted_data["hcp_name"].split()
        for part in name_parts:
            hcp_search = db.query(HCP).filter(
                HCP.first_name.like(f"%{part}%") | 
                HCP.last_name.like(f"%{part}%")
            ).first()
            if hcp_search:
                hcp_id = hcp_search.id
                break
    
    # If hcp_id provided or found, create interaction
    if hcp_id:
        # Convert type to uppercase for database
        interaction_type = get_interaction_type(extracted_data.get("interaction_type", "other"))
        
        interaction_data = {
            "hcp_id": hcp_id,
            "interaction_type": interaction_type,
            "notes": extracted_data.get("summary", chat_request.message),
            "sentiment_score": extracted_data.get("sentiment_score"),
            "key_topics": extracted_data.get("topics_discussed", []),
            "action_items": extracted_data.get("action_items", []),
            "follow_up_date": extracted_data.get("follow_up_date")
        }
        
        if interaction_data["follow_up_date"]:
            try:
                interaction_data["follow_up_date"] = datetime.strptime(
                    interaction_data["follow_up_date"], "%Y-%m-%d"
                ).date()
            except:
                interaction_data["follow_up_date"] = None
        
        # Check if we already created an interaction from this session
        existing_interaction = db.query(Interaction).filter(
            Interaction.hcp_id == hcp_id,
            Interaction.notes.like(f"%{chat_request.message[:50]}%")
        ).first()
        
        if not existing_interaction:
            db_interaction = Interaction(**interaction_data)
            db.add(db_interaction)
            db.commit()
            db.refresh(db_interaction)
    
    # Generate AI response
    ai_response = ai_service.generate_chat_response(chat_request.message)
    
    # Update session messages
    current_messages = session.messages or []
    current_messages.append({"role": "user", "content": chat_request.message})
    current_messages.append({"role": "assistant", "content": ai_response})
    session.messages = current_messages
    db.commit()
    
    response = ChatResponse(
        response=ai_response,
        session_id=chat_request.session_id,
        sentiment_score=extracted_data.get("sentiment_score"),
        key_topics=extracted_data.get("topics_discussed", []),
        action_items=extracted_data.get("action_items", []),
        follow_up_date=extracted_data.get("follow_up_date")
    )
    
    return response

@router.get("/chat/sessions", response_model=List[ChatSessionResponse])
async def get_chat_sessions(db: Session = Depends(get_db)):
    """Get all chat sessions"""
    sessions = db.query(ChatSession).all()
    return sessions