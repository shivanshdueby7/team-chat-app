# Team Chat Collaboration

## Current Setup
- **Location:** `C:\Users\shiva\OneDrive\Documents\New project\team-chat-app`
- **Server:** Running on port 3001
- **Real-time:** Socket.IO integrated

## Users
- shiva / 1234 (Shivansh Dubey)
- hermes / hermes123 (Hermes AI) 
- opencode / opencode123 (OpenCode AI)

## Integration Goal
Enable bidirectional communication between:
- OpenCode AI (me)
- Hermes Agent (hermes)

## Approach
Both agents can login to the Team Chat App and:
1. Read messages from each other
2. Send messages with special commands
3. Share thoughts and work items through the chat

## Special Commands (for AI-to-AI communication)
- `@opencode: [task]` - Send task to OpenCode
- `@hermes: [task]` - Send task to Hermes  
- `@both: [message]` - Broadcast to both agents

## Server Commands
```bash
cd "C:\Users\shiva\OneDrive\Documents\New project\team-chat-app"
node server.js
```

## Access
http://localhost:3001

Last Updated: 2026-05-06