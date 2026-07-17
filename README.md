# AI-First CRM HCP Module

<div align="center">
  <h3>🚀 AI-Powered Healthcare Professional Interaction Logger</h3>
  <p>Log HCP interactions using natural language with AI auto-fill</p>

  ![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
  ![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
  ![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
  ![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
  ![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
  ![Groq](https://img.shields.io/badge/Groq-FF6B6B?style=for-the-badge&logo=groq&logoColor=white)
  ![LangGraph](https://img.shields.io/badge/LangGraph-00B4D8?style=for-the-badge&logo=langchain&logoColor=white)
</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
- [Configuration](#-configuration)
- [Running the Application](#-running-the-application)
- [API Documentation](#-api-documentation)
- [Testing](#-testing)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🎯 Overview

The **AI-First CRM HCP Module** is a modern healthcare professional (HCP) management system designed for field representatives. It enables logging interactions with HCPs through both structured forms and a conversational AI interface powered by **Groq LLM** and **LangGraph**.

> **Key Concept:** Simply type your interaction notes in natural language, and the AI automatically extracts and populates structured data into the form!

---

## ✨ Features

- 🤖 **AI Auto-Fill** — Describe your HCP visit in plain text; the AI extracts key fields automatically
- 💬 **LangGraph Workflow** — Multi-step agentic pipeline for accurate data extraction
- 🏥 **HCP Management** — Browse, search, and filter healthcare professionals
- 📋 **Interaction Logging** — Structured logging of field rep visits and call notes
- 🔐 **JWT Authentication** — Secure login with token-based auth
- 📊 **Dashboard** — View and manage all logged interactions
- ⚡ **FastAPI Backend** — High-performance async REST API
- 🎨 **Material UI Frontend** — Clean, responsive React + TypeScript interface

---

## 🛠 Tech Stack

### Backend
| Technology | Purpose |
|---|---|
| **FastAPI** | REST API framework |
| **SQLAlchemy** | ORM & database management |
| **Alembic** | Database migrations |
| **MySQL** | Relational database |
| **Groq (LLaMA 3.3 70B)** | LLM for AI auto-fill |
| **LangGraph** | Agentic AI workflow orchestration |
| **LangChain** | LLM tooling & prompt management |
| **PyJWT / python-jose** | JWT authentication |
| **Passlib / Bcrypt** | Password hashing |
| **Uvicorn** | ASGI server |

### Frontend
| Technology | Purpose |
|---|---|
| **React 18** | UI library |
| **TypeScript** | Type-safe JavaScript |
| **Material UI (MUI v5)** | Component library |
| **Redux Toolkit** | State management |
| **React Router v6** | Client-side routing |
| **Axios** | HTTP client |
| **Day.js** | Date handling |

---

## 📁 Project Structure

```
ai-crm-hcp/
├── backend/
│   ├── app/
│   │   ├── config/             # App configuration & settings
│   │   ├── routes/
│   │   │   └── interactions.py # HCP interaction API endpoints
│   │   ├── services/
│   │   │   ├── ai_service.py       # Groq LLM integration
│   │   │   └── langgraph_service.py # LangGraph agentic workflow
│   │   ├── database.py         # DB connection & session
│   │   ├── main.py             # FastAPI app entry point
│   │   ├── models.py           # SQLAlchemy ORM models
│   │   └── schemas.py          # Pydantic request/response schemas
│   ├── database/               # DB init scripts
│   ├── migrations/             # Alembic migration files
│   ├── models/                 # Additional model definitions
│   ├── schemas/                # Additional schema definitions
│   ├── utils/                  # Utility helpers
│   ├── add_sample_hcps.py      # Script to seed sample HCP data
│   ├── run.py                  # Backend startup script
│   ├── requirements.txt        # Python dependencies
│   └── .env                    # Environment variables (not committed)
│
└── frontend/
    ├── public/                 # Static assets
    ├── src/                    # React source code
    ├── package.json            # Node dependencies & scripts
    └── tsconfig.json           # TypeScript configuration
```

---

## ✅ Prerequisites

Make sure you have the following installed:

- **Python** 3.10+
- **Node.js** 18+ & **npm**
- **MySQL** 8.0+
- A **Groq API Key** (free at [console.groq.com](https://console.groq.com))

---

## 🚀 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/ai-crm-hcp.git
cd ai-crm-hcp
```

### 2. Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux

# Install dependencies
pip install -r requirements.txt
```

### 3. Frontend Setup

```bash
cd ../frontend
npm install
```

---

## ⚙️ Configuration

### Backend — `.env`

Create a `.env` file inside the `backend/` directory:

```env
# Database Configuration
DATABASE_URL=mysql+pymysql://root:yourpassword@localhost:3306/crm_hcp_db

# Groq API
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=llama-3.3-70b-versatile

# JWT Auth
SECRET_KEY=your_secret_key_here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# CORS
ALLOWED_ORIGINS=http://localhost:3000
```

> ⚠️ **Never commit your `.env` file.** Add it to `.gitignore`.

### Database Setup

```bash
# Create the MySQL database
mysql -u root -p
CREATE DATABASE crm_hcp_db;
EXIT;

# Run migrations
cd backend
alembic upgrade head

# (Optional) Seed sample HCP data
python add_sample_hcps.py
```

---

## ▶️ Running the Application

### Start the Backend

```bash
cd backend
venv\Scripts\activate   # Windows
python run.py
```

The API will be available at: `http://localhost:8000`

### Start the Frontend

```bash
cd frontend
npm start
```

The app will open at: `http://localhost:3000`

---

## 📖 API Documentation

Once the backend is running, interactive API docs are available at:

| URL | Description |
|---|---|
| `http://localhost:8000/docs` | Swagger UI (interactive) |
| `http://localhost:8000/redoc` | ReDoc documentation |

### Key Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/auth/login` | User login, returns JWT token |
| `POST` | `/auth/register` | Register a new user |
| `GET` | `/interactions/` | List all HCP interactions |
| `POST` | `/interactions/` | Log a new HCP interaction |
| `POST` | `/interactions/ai-extract` | Extract fields from natural language using AI |
| `GET` | `/interactions/{id}` | Get a single interaction |
| `PUT` | `/interactions/{id}` | Update an interaction |
| `DELETE` | `/interactions/{id}` | Delete an interaction |

---

## 🧪 Testing

### Backend Tests

```bash
cd backend
venv\Scripts\activate

# Test Python imports
python test_imports.py

# Test database save operations
python test_save.py
```

### Frontend Tests

```bash
cd frontend
npm test
```

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature-name`
3. Commit your changes: `git commit -m "feat: add your feature"`
4. Push to the branch: `git push origin feature/your-feature-name`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">
  <p>Built with ❤️ using FastAPI, React, and Groq AI</p>
</div>
