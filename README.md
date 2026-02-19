# Test Plan AI Agent

A full-stack web application that automates test plan creation by integrating JIRA ticket data with LLM-powered analysis using customizable templates.

## Features

- **JIRA Integration**: Fetch tickets, validate credentials, browse recent tickets
- **Dual LLM Support**: Groq API (cloud) and Ollama (local)
- **Template Management**: Upload PDF templates, extract structure
- **Test Plan Generation**: AI-powered test plan creation based on JIRA data
- **Export Options**: Markdown, copy to clipboard, download
- **Secure Storage**: Encrypted API key storage

## Tech Stack

**Backend:**
- Node.js + Express
- TypeScript
- SQLite (local database)
- Groq SDK + Ollama REST API
- PDF parsing

**Frontend:**
- React + Vite
- TypeScript
- Tailwind CSS
- shadcn/ui components
- Zustand (state management)

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- Ollama (optional, for local LLM)

### Installation

1. **Clone and navigate to the project:**
```bash
cd intelligent-test-plan-agent
```

2. **Install backend dependencies:**
```bash
cd backend
npm install
```

3. **Install frontend dependencies:**
```bash
cd ../frontend
npm install
```

4. **Configure environment variables:**

Create `.env` file in the `backend` directory:
```env
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_API_TOKEN=your_token
JIRA_EMAIL=your_email
GROQ_API_KEY=your_groq_key
OLLAMA_BASE_URL=http://localhost:11434
PORT=3001
ENCRYPTION_KEY=your_32_char_key
```

### Running the Application

**Start the backend:**
```bash
cd backend
npm run dev
```

**Start the frontend (in a new terminal):**
```bash
cd frontend
npm run dev
```

**Access the application:**
- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

## Configuration

### JIRA Setup

1. Get your JIRA API token:
   - Go to https://id.atlassian.com/manage-profile/security/api-tokens
   - Click "Create API token"
   - Copy the token

2. Enter in Settings:
   - JIRA Base URL (e.g., https://company.atlassian.net)
   - Your email
   - API token
   - Click "Test Connection" to verify

### Groq Setup (Cloud LLM)

1. Sign up at https://console.groq.com
2. Get your API key
3. Enter in Settings → LLM Providers
4. Select model (Llama 3 70B, Mixtral, etc.)

### Ollama Setup (Local LLM)

1. Install Ollama: https://ollama.ai
2. Pull a model: `ollama pull llama3`
3. Start Ollama: `ollama serve`
4. Configure in Settings → LLM Providers

### Template Upload

1. Create a PDF with your test plan structure
2. Go to Settings → Templates
3. Upload your PDF
4. The system will extract the structure for use

## Usage

1. **Configure Settings:**
   - Go to Settings page
   - Set up JIRA credentials
   - Configure LLM provider
   - Upload templates (optional)

2. **Generate Test Plan:**
   - Enter a JIRA ticket ID (e.g., VWO-123)
   - Click "Fetch Ticket"
   - Select template and LLM provider
   - Click "Generate Test Plan"
   - View, copy, or download the result

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/settings/jira` | POST | Save JIRA config |
| `/api/settings/jira/test` | POST | Test JIRA connection |
| `/api/settings/llm` | POST | Save LLM config |
| `/api/settings/llm/models` | GET | List Ollama models |
| `/api/jira/fetch` | POST | Fetch JIRA ticket |
| `/api/jira/recent` | GET | Get recent tickets |
| `/api/templates` | GET | List templates |
| `/api/templates/upload` | POST | Upload PDF template |
| `/api/testplan/generate` | POST | Generate test plan |

## Project Structure

```
intelligent-test-plan-agent/
├── backend/
│   ├── src/
│   │   ├── routes/       # API routes
│   │   ├── services/     # Business logic
│   │   ├── utils/        # Utilities
│   │   └── types/        # TypeScript types
│   ├── data/             # SQLite database
│   └── templates/        # Default templates
├── frontend/
│   ├── src/
│   │   ├── components/   # UI components
│   │   ├── pages/        # Page components
│   │   ├── hooks/        # Custom hooks
│   │   └── services/     # API clients
│   └── public/
└── README.md
```

## License

MIT
