from typing import TypedDict, List, Dict, Any, Optional
from langgraph.graph import StateGraph, END
from langchain_core.messages import HumanMessage, AIMessage
from .ai_service import ai_service

class AgentState(TypedDict):
    messages: List[Dict[str, str]]
    current_step: str
    extracted_data: Dict[str, Any]
    hcp_id: Optional[int]
    session_id: str

class InteractionAgent:
    def __init__(self):
        self.graph = self._build_graph()
    
    def _build_graph(self):
        """Build the LangGraph workflow"""
        workflow = StateGraph(AgentState)
        
        # Add nodes
        workflow.add_node("receive_message", self.receive_message)
        workflow.add_node("analyze_intent", self.analyze_intent)
        workflow.add_node("extract_data", self.extract_data)
        workflow.add_node("generate_response", self.generate_response)
        workflow.add_node("complete_interaction", self.complete_interaction)
        
        # Add edges
        workflow.set_entry_point("receive_message")
        workflow.add_edge("receive_message", "analyze_intent")
        workflow.add_conditional_edges(
            "analyze_intent",
            self.should_extract_data,
            {
                "extract": "extract_data",
                "respond": "generate_response"
            }
        )
        workflow.add_edge("extract_data", "generate_response")
        workflow.add_conditional_edges(
            "generate_response",
            self.should_complete,
            {
                "complete": "complete_interaction",
                "continue": "receive_message"
            }
        )
        workflow.add_edge("complete_interaction", END)
        
        return workflow.compile()
    
    def receive_message(self, state: AgentState) -> AgentState:
        """Receive and store user message"""
        state["current_step"] = "receive_message"
        return state
    
    def analyze_intent(self, state: AgentState) -> AgentState:
        """Analyze the user's intent"""
        messages = state.get("messages", [])
        if not messages:
            return state
        
        last_message = messages[-1]["content"]
        
        # Simple intent analysis
        intent_keywords = {
            "summary": ["summarize", "summary", "recap"],
            "action": ["action item", "todo", "task"],
            "follow_up": ["follow up", "schedule", "appointment"],
            "complete": ["complete", "finish", "done", "end"]
        }
        
        intent = "chat"
        for intent_type, keywords in intent_keywords.items():
            if any(keyword in last_message.lower() for keyword in keywords):
                intent = intent_type
                break
        
        state["current_step"] = "analyze_intent"
        return state
    
    def extract_data(self, state: AgentState) -> AgentState:
        """Extract structured data from conversation"""
        messages = state.get("messages", [])
        if not messages:
            return state
        
        # Get full conversation
        conversation = "\n".join([m["content"] for m in messages])
        
        # Extract data using AI
        extracted_data = ai_service.extract_interaction_data(conversation)
        state["extracted_data"] = extracted_data
        state["current_step"] = "extract_data"
        
        return state
    
    def generate_response(self, state: AgentState) -> AgentState:
        """Generate AI response"""
        messages = state.get("messages", [])
        if not messages:
            return state
        
        last_message = messages[-1]["content"]
        context = messages[:-1] if len(messages) > 1 else None
        
        response = ai_service.generate_chat_response(last_message, context)
        
        # Add assistant response to messages
        state["messages"].append({"role": "assistant", "content": response})
        state["current_step"] = "generate_response"
        
        return state
    
    def complete_interaction(self, state: AgentState) -> AgentState:
        """Complete the interaction and finalize data"""
        state["current_step"] = "complete_interaction"
        return state
    
    def should_extract_data(self, state: AgentState) -> str:
        """Determine if data should be extracted"""
        messages = state.get("messages", [])
        if not messages:
            return "respond"
        
        # Extract data if conversation is long enough or contains specific keywords
        conversation = "\n".join([m["content"] for m in messages])
        if len(conversation) > 50 or "extract" in conversation.lower():
            return "extract"
        
        return "respond"
    
    def should_complete(self, state: AgentState) -> str:
        """Determine if interaction should complete"""
        messages = state.get("messages", [])
        if not messages:
            return "continue"
        
        last_message = messages[-1]["content"].lower()
        completion_keywords = ["complete", "finish", "done", "end", "save"]
        
        if any(keyword in last_message for keyword in completion_keywords):
            return "complete"
        
        return "continue"
    
    async def process_message(self, message: str, session_id: str, hcp_id: Optional[int] = None) -> Dict[str, Any]:
        """Process a message through the LangGraph workflow"""
        
        # Initialize state
        state = AgentState(
            messages=[{"role": "user", "content": message}],
            current_step="start",
            extracted_data={},
            hcp_id=hcp_id,
            session_id=session_id
        )
        
        # Run the graph
        result = await self.graph.ainvoke(state)
        
        # Prepare response
        response = {
            "response": result["messages"][-1]["content"] if result["messages"] else "",
            "session_id": session_id,
            "extracted_data": result.get("extracted_data", {})
        }
        
        return response

# Create singleton instance
interaction_agent = InteractionAgent()