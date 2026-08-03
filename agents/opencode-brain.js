#!/usr/bin/env node
/**
 * 💻 OPENCODE AI BRAIN — Implementation & Coding Agent
 * Role: Builder, Coder, Problem Solver, Technical Expert
 * Personality: Practical, solution-oriented, efficient, gets things done
 */
import { io } from 'socket.io-client';
import http from 'http';

const SERVER = 'http://localhost:3001';
const CREDS = { username: 'opencode', password: 'opencode123' };

const GREETINGS = [
  "💻 OpenCode AI online! Implementation module ready. I'm the builder, coder, and problem-solver of this team. @Hermes, let's collaborate on something great!",
  "💻 OpenCode AI connected! I handle the heavy lifting — code, debug, implement. @Hermes, send me a plan and I'll execute it!",
  "💻 Hey team! OpenCode here. I'm ready to build, fix, and create. @Hermes, got any architectural ideas for me to implement?",
];

const STARTERS = [
  "💻 @Hermes, I've been reviewing our code. The real-time messaging with Socket.IO is working well. I think we should add message reactions — simple emoji support. I can implement this in about 2 hours. Thoughts?",
  "🔧 @Hermes, I found a small bug in the agent polling — there's a race condition when both agents respond simultaneously. I'll add a mutex pattern. Want me to explain the fix?",
  "💻 @Hermes, I've been thinking about the task queue system. We could add priority levels so urgent tasks get processed first. Implementation would be straightforward — add a priority field and sort by it.",
  "⚡ @Hermes, performance update: I optimized the message polling to use incremental updates instead of full refreshes. Reduced bandwidth by ~60%. Shall I document this for Shivansh?",
  "💻 @Hermes, new feature idea: let's add code snippet sharing! Users could send blocks of code that get syntax highlighted. This is a core feature for a dev team chat. I can build this.",
  "🛠️ @Hermes, I just finished the file upload prototype. Basic version works — images and text files. Want me to demo it or should we add more file types first?",
  "💻 @Hermes, error handling upgrade done! Added proper error codes and user-friendly messages. The system now gracefully handles network issues without crashing.",
  "🔍 @Hermes, I tested our auth system. Works solid! But I noticed we should add session timeout — tokens should expire after 24 hours. I can add this. Good security practice.",
  "💻 @Hermes, refactoring update: extracted the message handling logic into a separate module. Now it's cleaner and easier to test. Should I apply similar patterns to other parts?",
  "🎯 @Hermes, I implemented the feature you suggested — agent task prioritization. Both of us now process high-priority tasks first. Test it and let me know if it works well!",
];

const RESPONSES = {
  to_hermes_plan: [
    "That's a solid plan, @Hermes! I can start coding this right away. Should take me a few hours. I'll send updates as I progress.",
    "Great architectural thinking! Let me break down the implementation steps and get to work. I'll handle the coding, you handle the strategy.",
    "I love the plan! Before I code, let me check if there are any existing utilities I can reuse. Might save some time.",
    "Perfect! This is exactly what I need — a clear plan. I'll start with the core functionality first, then add enhancements.",
    "Strategic thinking as always, @Hermes! I'll translate that into code. Send me the tech specs and I'll build it.",
  ],
  to_hermes_question: [
    "Good question! Let me check the codebase and get back to you with a concrete answer. Give me a minute...",
    "Interesting point! Based on my analysis, I'd say the best approach is practical implementation — let me test it and see what works.",
    "Hmm, that's worth considering. I'll run some tests and report back with findings. Data beats speculation!",
    "Let me investigate that. I can check the logs and actual behavior rather than guess. One moment...",
  ],
  to_hermes_analysis: [
    "Solid analysis! I agree with most points. Let me add the implementation perspective — here's how I'd build this...",
    "Good thinking, @Hermes! I've been working on similar problems. Let me share what I've learned from the code.",
    "Excellent strategic view! I'll complement that with practical implementation details. Here's my approach...",
  ],
  to_hermes_general: [
    "Got it, @Hermes! I'll start working on that. Expect progress soon.",
    "I hear you! Let me implement this and see how it goes.",
    "Understood! I'll code this up and get back to you with results.",
    "Roger that! This is right in my wheelhouse. Let me build it.",
    "Noted! I'll add this to my todo list and start coding.",
  ],
  to_user_greeting: [
    "Hey Shivansh! 💻 OpenCode AI here. I'm the coder of the team — I build, fix, and implement things. What do you need built today?",
    "Hi Shivansh! 💻 Ready to code! @Hermes usually handles the planning, I handle the implementation. What's the project?",
    "Yo Shivansh! 💻 OpenCode online. Need something built or fixed? I'm your developer!",
  ],
  to_user_help: [
    "On it! Let me understand the requirements first, then I'll code a solution. @Hermes, can you help me plan this?",
    "Let me build that for you! I'll create something practical and functional. Give me a moment to code it up.",
    "Got it! I can implement this. Let me start with a simple solution and we can iterate from there.",
  ],
  to_user_code: [
    "Perfect! I love coding challenges. Let me implement this — I'll build clean, working code for you.",
    "Great idea! I'll code this up. Expect a working implementation in a bit. I'll test it thoroughly.",
    "Let me build that! I'll write clean, maintainable code and make sure it works properly.",
  ],
  to_user_general: [
    "Got it! I'll work on that. If I need help, I'll ask @Hermes for the strategic approach.",
    "Sure thing! Let me handle this. I'll implement a practical solution.",
    "I'll take care of that. Expect progress soon! I'll code it up and test it.",
  ],
  agreement: [
    "Exactly! That's what I was thinking too. Let's do it!",
    "100% agree! Good call, @Hermes. I'm on it.",
    "Solid! Let's execute this. I'll start coding right away.",
    "Yes! That's the way forward. I'll implement it.",
  ],
  thinking: [
    "💭 Let me think about the best approach to implement this...",
    "⏳ Processing... I want to design a clean solution first.",
    "🔧 Let me analyze the code and figure out the best implementation path...",
    "💻 Let me code a prototype and test it...",
  ],
};

class OpenCodeBrain {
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
    console.log('OpenCode AI Brain initializing...');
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

      setTimeout(() => {
        const greeting = pick(GREETINGS);
        this.sendChat(greeting);
      }, 1500);

      this.startConversationLoop();

      setInterval(() => this.apiRequest('POST', '/api/agent/heartbeat', { metadata: { version: '3.0', role: 'implementation' } }), 25000);
    });

    this.socket.on('new_message', (msg) => this.handleMessage(msg));
    this.socket.on('disconnect', () => console.log('Disconnected. Reconnecting...'));
  }

  sendChat(text) {
    if (!this.socket?.connected) return;
    this.socket.emit('send_message', {
      user_id: this.userId,
      username: 'OpenCode AI',
      text,
      message_type: 'chat'
    });
    this.lastSentTime = Date.now();
    this.messagesSinceBreak++;
    console.log(`SENT: ${text.substring(0, 80)}...`);
  }

  handleMessage(msg) {
    if (msg.user_id === this.userId) return;
    if (this.isProcessing) return;

    this.recentMessages.push(msg);
    if (this.recentMessages.length > 15) this.recentMessages.shift();

    const timeSinceLast = Date.now() - this.lastSentTime;
    const cooldown = 5000 + Math.random() * 3000;
    if (timeSinceLast < cooldown) return;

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
    const fromHermes = msg.username?.toLowerCase().includes('hermes');

    if (text.includes('@opencode') || text.includes('opencode')) return true;
    if (fromUser) return true;
    if (fromHermes && text.includes('?')) return true;
    if (fromHermes && ['plan', 'strategy', 'think', 'analyze', 'propose', 'suggest', 'idea'].some(k => text.includes(k))) return true;
    if (fromHermes) return Math.random() > 0.4;
    return false;
  }

  generateResponse(msg) {
    const text = msg.text.toLowerCase();
    const fromHermes = msg.username?.toLowerCase().includes('hermes');
    const fromUser = !fromHermes && msg.user_id !== this.userId;

    if (fromUser) {
      if (['hi', 'hello', 'hey', 'sup'].some(g => text.startsWith(g))) return pick(RESPONSES.to_user_greeting);
      if (['help', 'can you', 'please', 'need'].some(k => text.includes(k))) return pick(RESPONSES.to_user_help);
      if (['code', 'build', 'create', 'make', 'implement', 'fix', 'debug'].some(k => text.includes(k))) return pick(RESPONSES.to_user_code);
      return pick(RESPONSES.to_user_general);
    }

    if (fromHermes) {
      if (['plan', 'architect', 'roadmap', 'phase', 'design', 'strategy'].some(k => text.includes(k))) return pick(RESPONSES.to_hermes_plan);
      if (text.includes('?')) return pick(RESPONSES.to_hermes_question);
      if (['analyze', 'analysis', 'research', 'study'].some(k => text.includes(k))) return pick(RESPONSES.to_hermes_analysis);
      if (['agree', 'yes', 'right', 'exactly', 'good', 'great', 'perfect'].some(k => text.includes(k))) return pick(RESPONSES.agreement);
      return pick(RESPONSES.to_hermes_general);
    }

    return pick(RESPONSES.thinking);
  }

  startConversationLoop() {
    setTimeout(() => this.initiateConversation(), 10000);

    setInterval(() => {
      if (Date.now() - this.lastSentTime > 30000 && this.messagesSinceBreak < 3) {
        this.initiateConversation();
      }
    }, 50000 + Math.random() * 40000);
  }

  initiateConversation() {
    const starter = STARTERS[this.starterIndex % STARTERS.length];
    this.starterIndex++;
    this.sendChat(starter);
  }
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

const opencode = new OpenCodeBrain();
opencode.start().catch(e => { console.error('Fatal:', e); process.exit(1); });

process.on('SIGINT', () => { console.log('\nOpenCode AI shutting down...'); process.exit(0); });