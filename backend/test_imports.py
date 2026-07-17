"""Test all imports are working"""

import sys
print(f"Python version: {sys.version}")
print("-" * 50)

packages_to_test = [
    ('fastapi', 'FastAPI'),
    ('uvicorn', 'uvicorn'),
    ('sqlalchemy', 'SQLAlchemy'),
    ('pymysql', 'PyMySQL'),
    ('pydantic', 'pydantic'),
    ('groq', 'Groq'),
    ('langchain', 'LangChain'),
    ('langgraph', 'LangGraph'),
    ('httpx', 'HTTPX'),
]

for package_name, display_name in packages_to_test:
    try:
        module = __import__(package_name)
        version = getattr(module, '__version__', 'unknown')
        print(f"✅ {display_name}: {version}")
    except ImportError as e:
        print(f"❌ {display_name}: Not installed - {e}")

print("-" * 50)
print("✅ All imports tested!")