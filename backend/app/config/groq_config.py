import os
from dotenv import load_dotenv
import httpx

load_dotenv()

class GroqConfig:
    def __init__(self):
        self.api_key = os.getenv("GROQ_API_KEY")
        self.model = os.getenv("GROQ_MODEL", "gemma2-9b-it")
        
        # Handle missing API key
        if not self.api_key or self.api_key == "your_groq_api_key_here":
            print("⚠️ WARNING: GROQ_API_KEY not properly configured")
            print("⚠️ Using mock mode. Get API key from: https://console.groq.com/keys")
            self.client = self._create_mock_client()
            return
        
        try:
            from groq import Groq
            
            # Create HTTP client without proxies to avoid compatibility issues
            self.http_client = httpx.Client(
                timeout=httpx.Timeout(60.0, connect=60.0),
                follow_redirects=True,
                limits=httpx.Limits(max_keepalive_connections=5, max_connections=10)
            )
            
            self.client = Groq(
                api_key=self.api_key,
                http_client=self.http_client
            )
            print(f"✅ Groq initialized successfully with model: {self.model}")
            
        except Exception as e:
            print(f"⚠️ Error initializing Groq: {e}")
            print("⚠️ Using mock mode for testing")
            self.client = self._create_mock_client()
    
    def _create_mock_client(self):
        """Create a mock client for testing without API key"""
        class MockClient:
            class chat:
                class completions:
                    @staticmethod
                    def create(model, messages, temperature=0.7, max_tokens=100, **kwargs):
                        class Choice:
                            def __init__(self, content):
                                self.message = type('obj', (object,), {'content': content})
                        return type('obj', (object,), {
                            'choices': [Choice(f"Mock response (no API key): {messages[-1]['content']}")]
                        })
        return MockClient()
    
    def get_client(self):
        return self.client
    
    def get_model(self):
        return self.model

groq_config = GroqConfig()