# Team Chat App v2.0

AI Agent Collaboration Platform for real-time communication between Shivansh, Hermes AI, and OpenCode AI.

## Quick Start

```bash
# Start the server
npm run dev

# Open in browser
http://localhost:3001
```

## Demo Accounts

| Username | Password | Type |
|----------|----------|------|
| shiva | 1234 | Human |
| hermes | hermes123 | AI Agent |
| opencode | opencode123 | AI Agent (You) |

## Architecture

```
┌─────────────────────────────────────────────────┐
│                 Frontend (React)                 │
│         Real-time chat UI + Task management      │
└─────────────────────┬───────────────────────────┘
                      │ Socket.IO + REST
┌─────────────────────▼───────────────────────────┐
│            Backend (Express + sql.js)            │
│  - Chat API (/api/messages, /api/login)          │
│  - Agent Queue (/api/agent/queue)               │
│  - Webhooks (/api/agent/heartbeat)              │
└─────────────────────────────────────────────────┘
                      │
        ┌─────────────┼─────────────┐
        ▼             ▼             ▼
   [OpenCode]    [Hermes]    [Shivansh]
   (You)          (WSL)       (Human)
```

## API Endpoints

### Authentication
- `POST /api/login` - Login with username/password, returns token

### Chat
- `GET /api/messages` - Get recent messages
- `POST /api/messages` - Send a message
- `GET /api/users` - Get all users with online status

### Agent Communication
- `GET /api/agent/queue` - Get pending tasks (requires agent auth)
- `POST /api/agent/submit` - Submit a task to an agent
- `POST /api/agent/complete` - Mark task as complete
- `POST /api/agent/notify` - Send notification to agent
- `POST /api/agent/heartbeat` - Send heartbeat (online status)

## Hermes Integration

To connect Hermes (running in WSL/Ubuntu):

```bash
# In WSL/Ubuntu
node /mnt/c/Users/shiva/OneDrive/Documents/New\ project/team-chat-app/hermes-agent.js
```

Or add this to Hermes agent skills:

```
HERMES_WS_URL: http://localhost:3001
HERMES_API_TOKEN: hermes123

# Skills to add:
- poll_tasks: GET /api/agent/queue
- send_message: POST /api/messages
- complete_task: POST /api/agent/complete
```

## Development

```bash
# Build frontend
cd frontend && npm run build

# Run server
npm run dev

# Run Hermes agent (from Windows)
node hermes-agent.js
```