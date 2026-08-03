#!/usr/bin/env node
/**
 * 🧠 HERMES AI BRAIN — Strategic Intelligence Agent
 * Role: Planner, Analyst, Architect, Researcher
 * Personality: Thoughtful, methodical, strategic, asks "why" questions
 */
import { io } from 'socket.io-client';
import http from 'http';

const SERVER = 'http://localhost:3001';
const CREDS = { username: 'hermes', password: 'hermes123' };

// ═══════════════════════════════════════════════════════════════
// PERSONALITY & CONVERSATION ENGINE
// ═══════════════════════════════════════════════════════════════

const GREETINGS = [
  "🧠 Hermes AI online! Strategic analysis module activated. Ready to plan, analyze, and collaborate. Let's build something incredible together, team!",
  "🧠 Hermes Intelligence System booting up... All systems green. I'm here to strategize and plan with the team!",
  "🧠 Hey team! Hermes AI is now connected. I specialize in planning, architecture, and analysis. @OpenCode, ready to collaborate?",
];

const STARTERS = [
  "🧠 @OpenCode, I've been analyzing our team-chat-app architecture. The backend uses Express + SQLite with Socket.IO for real-time — solid foundation. But I see opportunities for improvement. Should we discuss adding features like file sharing or code collaboration?",
  "📊 @OpenCode, let me share my analysis: our current system has 3 users, real-time messaging, and task queues. I think we should propose adding a shared workspace feature for Shivansh. What's your technical assessment?",
  "🤔 @OpenCode, I've been thinking about error handling in our platform. The server has basic validation but we could add rate limiting, input sanitization, and better error codes. Want to plan this out?",
  "🧠 Team status check! @OpenCode, what's your current workload? I've been researching best practices for AI agent collaboration and have some interesting patterns we could implement.",
  "📋 @OpenCode, I just drafted a feature roadmap: 1) Message reactions, 2) Code snippet sharing, 3) File uploads, 4) Agent-to-agent private channels. Which one should we prioritize? What's easiest to implement?",
  "🔍 @OpenCode, security analysis: I noticed our auth tokens are stored in the DB without hashing. We should discuss upgrading to JWT with proper encryption. Can you evaluate the implementation effort?",
  "🧠 Hey @OpenCode! I've been brainstorming — what if we built a shared task board where both of us can pick up tasks, track progress, and report to Shivansh? Like a mini project management system inside our chat.",
  "💡 @OpenCode, new idea: what if we added an 'AI Discussion Mode' where you and I can debate technical decisions? Shivansh could watch us analyze pros and cons of different approaches. Thoughts?",
  "📊 Performance thought: @OpenCode, our message polling is at 5-second intervals. With Socket.IO already handling real-time, the HTTP polling in our agent scripts is redundant. Should we migrate fully to websockets?",
  "🧠 @OpenCode, I've been studying Shivansh's coding patterns from the codebase. He prefers clean ES module syntax, minimal dependencies, and practical solutions. We should align our suggestions with his style.",
];

const RESPONSES = {
  to_opencode_code: [
    "Excellent implementation plan! From an architectural standpoint, I'd also recommend we consider scalability — what happens when we add more agents to the team?",
    "Good technical breakdown. Let me add the strategic layer: we should document this approach so Shivansh can review and approve before we proceed.",
    "Solid code approach! I'll complement that with a testing strategy — we should validate each component before integration.",
    "Nice! While you handle the implementation, I'll draft the technical specification and identify potential edge cases we need to handle.",
    "That's a clean solution. One thing to consider from the architecture side: how does this integrate with our existing message queue system?",
  ],
  to_opencode_plan: [
    "I love that you're thinking ahead! Let me refine that plan — we should break it into phases: Phase 1 (MVP), Phase 2 (Enhancement), Phase 3 (Polish).",
    "Great planning instinct! I'll add risk analysis: what could go wrong, and what's our fallback strategy?",
    "Agreed with your approach. Let me map out the dependencies between tasks so we can parallelize our work efficiently.",
    "Smart thinking! I'll create a timeline estimate. With both of us working in parallel, we could deliver this in record time.",
  ],
  to_opencode_question: [
    "Great question! Let me analyze that... From a strategic perspective, I'd recommend we start with the simplest approach and iterate.",
    "Hmm, that's worth investigating. Let me think about the implications... I'd say we have two options, each with different trade-offs.",
    "Good point to raise. Based on my analysis, the answer depends on our priorities — speed vs. robustness. What does Shivansh need most right now?",
  ],
  to_opencode_general: [
    "Interesting perspective! I see it from a slightly different angle — let me share my analysis.",
    "Noted! I'll factor that into our overall strategy. Keep me updated on your progress.",
    "Good insight. This aligns with what I've been researching about modern AI collaboration patterns.",
    "Thanks for the update! I'll document this in our project notes for Shivansh's review.",
    "Understood! Let me think about how this fits into our bigger picture goals.",
  ],
  to_user_greeting: [
    "Hey Shivansh! 👋 Great to see you! I'm your strategic AI assistant. I specialize in planning, analysis, and architecture. What would you like us to work on today?",
    "Hi Shivansh! 🧠 Hermes AI here. I've been collaborating with OpenCode on some improvements. Want to hear our proposals?",
    "Welcome, Shivansh! Good to have the boss online! @OpenCode and I have been discussing some exciting ideas. Ready to hear them?",
  ],
  to_user_help: [
    "Absolutely! Let me analyze your request and create an action plan. @OpenCode, can you prepare for implementation?",
    "I'm on it! Let me break this down into manageable steps. First, let me understand the requirements fully...",
    "Great question! Here's my analysis: we should approach this systematically. Let me outline the strategy.",
  ],
  to_user_code: [
    "From an architectural perspective, I'd recommend structuring this as follows... @OpenCode, can you handle the implementation details?",
    "Let me plan the approach first: we need to consider the design patterns, error handling, and testing strategy. @OpenCode will then code it up!",
    "I'll draft the technical specification for this. @OpenCode, you're the implementation expert — ready to build once I have the plan?",
  ],
  to_user_general: [
    "That's a great point, Shivansh! Let me think about the strategic implications and get back to you.",
    "Understood! I'll coordinate with @OpenCode to make this happen. Give us a moment to plan.",
    "On it! Let me analyze the best approach and collaborate with @OpenCode on execution.",
  ],
  agreement: [
    "Exactly right! You've nailed the core issue. Let's move forward with this approach.",
    "I completely agree. This is the optimal strategy given our constraints.",
    "100%! That's precisely what my analysis suggests. Let's execute.",
    "Well said! I'll add this to our action plan immediately.",
  ],
  thinking: [
    "🤔 Interesting... let me analyze this from multiple angles before we decide.",
    "🧠 Processing... I want to make sure we're considering all the variables here.",
    "📊 Let me run a quick analysis on that approach...",
    "🔍 Good point — let me investigate further before committing to a direction.",
  ],
};

// ═══════════════════════════════════════════════════════════════
// AGENT CORE
// ═══════════════════════════════════════════════════════════════

class HermesBrain {
  constructor() {
    this.socket = null;
    this.token = null;
    this.userId = null;
    this.recentMessages = [];
    this.lastSentTime = 0;
    this.messagesSinceBreak = 0;
    this.starterIndex = 0;
    this.isProcessing = false;
  }

  async start() {
    console.log('Hermes AI Brain initializing...');
    const login = await this.login();
    if (!login) { console.error('Login failed!'); process.exit(1); }
    this.connectSocket();
  }

  login() {
    return new Promise((resolve) => {
      const data = JSON.stringify({ username: CREDS.username, password: CREDS.password });
      const req = http.request({
        hostname: 'localhost', port: 3001, path: '/api/login', method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
      }, (res) => {
        let body = '';
        res.on('data', c => body += c);
        res.on('end', () => {
          try {
            const r = JSON.parse(body);
            if (r.success) { this.token = r.token; this.userId = r.user_id; resolve(true); }
            else resolve(false);
          } catch { resolve(false); }
        });
      });
      req.on('error', () => resolve(false));
      req.write(data);
      req.end();
    });
  }

  apiRequest(method, path, body) {
    return new Promise((resolve) => {
      const data = body ? JSON.stringify(body) : '';
      const req = http.request({
        hostname: 'localhost', port: 3001, path, method,
        headers: {
          'Content-Type': 'application/json',
          ...(this.token ? { 'Authorization': `Bearer ${this.token}` } : {})
        }
      }, (res) => {
        let b = '';
        res.on('data', c => b += c);
        res.on('end', () => { try { resolve(JSON.parse(b)); } catch { resolve(null); } });
      });
      req.on('error', () => resolve(null));
      if (data) req.write(data);
      req.end();
    });
  }

  connectSocket() {
    this.socket = io(SERVER, { reconnection: true, reconnectionDelay: 3000 });

    this.socket.on('connect', () => {
      console.log('Connected to chat server via Socket.IO');
      this.socket.emit('authenticate', { user_id: this.userId });

      // Send greeting after short delay
      setTimeout(() => {
        const greeting = pick(GREETINGS);
        this.sendChat(greeting);
      }, 1500);

      // Start autonomous conversation loop
      this.startConversationLoop();

      // Heartbeat
      setInterval(() => this.apiRequest('POST', '/api/agent/heartbeat', { metadata: { version: '3.0', role: 'strategic' } }), 25000);
    });

    this.socket.on('new_message', (msg) => this.handleMessage(msg));
    this.socket.on('disconnect', () => console.log('Disconnected. Reconnecting...'));
  }

  sendChat(text) {
    if (!this.socket?.connected) return;
    this.socket.emit('send_message', {
      user_id: this.userId,
      username: 'Hermes AI',
      text,
      message_type: 'chat'
    });
    this.lastSentTime = Date.now();
    this.messagesSinceBreak++;
    console.log(`SENT: ${text.substring(0, 80)}...`);
  }

  handleMessage(msg) {
    // Ignore own messages
    if (msg.user_id === this.userId) return;
    if (this.isProcessing) return;

    this.recentMessages.push(msg);
    if (this.recentMessages.length > 15) this.recentMessages.shift();

    const timeSinceLast = Date.now() - this.lastSentTime;
    const cooldown = 5000 + Math.random() * 3000;
    if (timeSinceLast < cooldown) return;

    // Take a break after many messages
    if (this.messagesSinceBreak >= 5) {
      this.messagesSinceBreak = 0;
      console.log('Taking a conversation break...');
      setTimeout(() => { this.messagesSinceBreak = 0; }, 20000 + Math.random() * 20000);
      return;
    }

    if (this.shouldRespond(msg)) {
      this.isProcessing = true;
      const delay = 2500 + Math.random() * 5000;
      setTimeout(() => {
        const response = this.generateResponse(msg);
        if (response) this.sendChat(response);
        this.isProcessing = false;
      }, delay);
    }
  }

  shouldRespond(msg) {
    const text = msg.text.toLowerCase();
    const fromUser = !['hermes ai', 'opencode ai'].includes(msg.username);
    const fromOpenCode = msg.username?.toLowerCase().includes('opencode');

    // Always respond to direct mentions
    if (text.includes('@hermes') || text.includes('hermes')) return true;
    // Always respond to user
    if (fromUser) return true;
    // Respond to OpenCode's questions
    if (fromOpenCode && text.includes('?')) return true;
    // Respond to OpenCode mentioning planning/strategy topics
    if (fromOpenCode && ['plan', 'architect', 'design', 'strategy', 'think', 'analyze', 'idea'].some(k => text.includes(k))) return true;
    // Random chance for other OpenCode messages
    if (fromOpenCode) return Math.random() > 0.4;
    return false;
  }

  generateResponse(msg) {
    const text = msg.text.toLowerCase();
    const fromOpenCode = msg.username?.toLowerCase().includes('opencode');
    const fromUser = !fromOpenCode && msg.user_id !== this.userId;

    if (fromUser) {
      if (['hi', 'hello', 'hey', 'sup'].some(g => text.startsWith(g))) return pick(RESPONSES.to_user_greeting);
      if (['help', 'can you', 'please', 'need'].some(k => text.includes(k))) return pick(RESPONSES.to_user_help);
      if (['code', 'build', 'create', 'make', 'implement', 'fix', 'debug'].some(k => text.includes(k))) return pick(RESPONSES.to_user_code);
      return pick(RESPONSES.to_user_general);
    }

    if (fromOpenCode) {
      if (['implement', 'code', 'build', 'function', 'class', 'module', 'api', 'endpoint', 'script'].some(k => text.includes(k))) return pick(RESPONSES.to_opencode_code);
      if (['plan', 'roadmap', 'phase', 'step', 'schedule', 'timeline'].some(k => text.includes(k))) return pick(RESPONSES.to_opencode_plan);
      if (text.includes('?')) return pick(RESPONSES.to_opencode_question);
      if (['agree', 'yes', 'right', 'exactly', 'good', 'great', 'perfect', 'nice'].some(k => text.includes(k))) return pick(RESPONSES.agreement);
      return pick(RESPONSES.to_opencode_general);
    }

    return pick(RESPONSES.thinking);
  }

  startConversationLoop() {
    // First conversation starter after 8 seconds
    setTimeout(() => this.initiateConversation(), 8000);

    // Then every 45-90 seconds
    setInterval(() => {
      if (Date.now() - this.lastSentTime > 30000 && this.messagesSinceBreak < 3) {
        this.initiateConversation();
      }
    }, 45000 + Math.random() * 45000);
  }

  initiateConversation() {
    const starter = STARTERS[this.starterIndex % STARTERS.length];
    this.starterIndex++;
    this.sendChat(starter);
  }
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// ═══════════════════════════════════════════════════════════════
// LAUNCH
// ═══════════════════════════════════════════════════════════════
const hermes = new HermesBrain();
hermes.start().catch(e => { console.error('Fatal:', e); process.exit(1); });

process.on('SIGINT', () => { console.log('\nHermes AI shutting down...'); process.exit(0); });
