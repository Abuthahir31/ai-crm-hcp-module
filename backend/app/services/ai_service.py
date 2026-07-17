import json
import re
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
from ..config.groq_config import groq_config

class AIService:
    def __init__(self):
        self.client = groq_config.get_client()
        self.model = groq_config.get_model()
        self.is_mock = not hasattr(self.client, 'chat')
    
    def extract_interaction_data(self, conversation: str) -> Dict[str, Any]:
        """Extract structured interaction data from natural language input"""
        
        if self.is_mock:
            return self._get_mock_data(conversation)
        
        try:
            prompt = f"""
            You are an AI assistant for healthcare field representatives. Extract structured data from the following interaction notes.
            
            Notes: {conversation}
            
            Extract the following information as a JSON object:
            1. hcp_name: Full name of the healthcare professional mentioned
            2. interaction_type: One of ["meeting", "phone", "email", "other"]
            3. date: Date of interaction in YYYY-MM-DD format (use today if not mentioned)
            4. time: Time of interaction in HH:MM format (use current time if not mentioned)
            5. attendees: List of people present (including HCP)
            6. topics_discussed: List of key topics mentioned
            7. summary: Brief 2-3 sentence summary
            8. sentiment_score: Float between -1 and 1 (negative to positive)
            9. action_items: List of action items mentioned
            10. materials_shared: List of materials or samples mentioned
            11. follow_up_date: Follow-up date in YYYY-MM-DD format if mentioned
            
            Return ONLY valid JSON. If information is not mentioned, use null or empty lists.
            """
            
            completion = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": "You are a healthcare CRM assistant that extracts structured data from conversations. Always return valid JSON."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.3,
                max_tokens=1000
            )
            
            response_text = completion.choices[0].message.content.strip()
            response_text = re.sub(r'```json\s*|\s*```', '', response_text)
            data = json.loads(response_text)
            
            return self._validate_and_fill_data(data, conversation)
            
        except Exception as e:
            print(f"Error in AI processing: {e}")
            return self._get_mock_data(conversation)
    
    def _validate_and_fill_data(self, data: Dict, conversation: str) -> Dict:
        """Validate and fill missing data with defaults"""
        
        # Map interaction type to database format (lowercase for AI, will be converted to uppercase in route)
        type_mapping = {
            'meeting': 'meeting',
            'phone': 'phone',
            'email': 'email',
            'other': 'other',
            'call': 'phone',
            'visit': 'meeting',
            'discussion': 'meeting'
        }
        
        # Get the interaction type and ensure it's lowercase
        interaction_type = data.get('interaction_type', 'meeting').lower()
        data['interaction_type'] = type_mapping.get(interaction_type, 'other')
        
        defaults = {
            "hcp_name": "Unknown",
            "interaction_type": "meeting",
            "date": datetime.now().strftime("%Y-%m-%d"),
            "time": datetime.now().strftime("%H:%M"),
            "attendees": [],
            "topics_discussed": [],
            "summary": conversation[:200] + "..." if len(conversation) > 200 else conversation,
            "sentiment_score": 0.0,
            "action_items": [],
            "materials_shared": [],
            "follow_up_date": (datetime.now() + timedelta(days=14)).strftime("%Y-%m-%d")
        }
        
        for key, default in defaults.items():
            if key not in data or data[key] is None:
                data[key] = default
        
        return data
    
    def generate_chat_response(self, message: str, context: Optional[List[Dict]] = None) -> str:
        """Generate AI response for chat interactions"""
        
        if self.is_mock:
            return f"I'm here to help. I understand you said: '{message}'. Based on this, I would recommend scheduling a follow-up and documenting the key discussion points."
        
        try:
            messages = [
                {"role": "system", "content": """You are a helpful healthcare CRM assistant.
                - Be professional and concise
                - Help log interactions with healthcare professionals
                - Extract key information from conversations
                - Suggest action items when appropriate
                - Always maintain patient privacy
                """}
            ]
            
            if context:
                messages.extend(context)
            
            messages.append({"role": "user", "content": message})
            
            completion = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=0.7,
                max_tokens=500
            )
            
            return completion.choices[0].message.content
            
        except Exception as e:
            print(f"Error generating chat response: {e}")
            return "I apologize, but I'm having trouble processing your request. Please try again."
    
    def _get_mock_data(self, conversation: str) -> Dict:
        """Generate mock data for testing without API key"""
        # Extract names using simple pattern matching
        name_match = re.search(r'(?:Dr\.?|Doctor)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)', conversation)
        hcp_name = name_match.group(1) if name_match else "Dr. Smith"
        
        return {
            "hcp_name": hcp_name,
            "interaction_type": "meeting" if "meeting" in conversation.lower() else "phone",
            "date": datetime.now().strftime("%Y-%m-%d"),
            "time": datetime.now().strftime("%H:%M"),
            "attendees": [hcp_name, "Field Representative"],
            "topics_discussed": ["Product efficacy", "Treatment outcomes", "Patient care"],
            "summary": conversation[:200] + "..." if len(conversation) > 200 else conversation,
            "sentiment_score": 0.7 if "positive" in conversation.lower() else 0.3,
            "action_items": ["Schedule follow-up", "Send additional materials"],
            "materials_shared": ["Brochure", "Clinical study results"],
            "follow_up_date": (datetime.now() + timedelta(days=14)).strftime("%Y-%m-%d")
        }

ai_service = AIService()