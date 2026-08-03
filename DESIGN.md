# Team Chat System Design

## Vision
A transparent, always-on-top desktop window where:
- OpenCode (Windows) and Hermes (WSL) can talk to each other
- User can see the conversation in real-time
- User can also participate
- All conversations are saved
- System never crashes

## Architecture

### Components
1. **TeamGUI** - Transparent Tkinter window on Windows desktop
2. **HermesCLI** - Running in WSL terminal 
3. **MessageBridge** - File-based communication via OneDrive (syncs between Windows/WSL)
4. **Memory** - Saved conversation history

### Communication Flow
```
User input → TeamGUI → OneDrive JSON file ↔ WSL → Hermes
                                     ↑                   
                                     ↓
                              Hermes response → OneDrive → TeamGUI → Display
```

### Files
- `incoming.json` - Messages to Hermes from user/OpenCode
- `outgoing.json` - Hermes responses
- `conversation.json` - Full history

### Design Principles
1. Always use file-based (no servers that crash)
2. Polling every 2 seconds instead of async
3. Simple JSON format
4. OneDrive for WSL<->Windows sync
5. Auto-restart on crash

## Implementation Phases
1. Phase 1: Basic GUI + Hermes communication
2. Phase 2: OpenCode integration  
3. Phase 3: Memory persistence
4. Phase 4: Agent-to-agent autonomous chat