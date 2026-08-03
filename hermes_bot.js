#!/usr/bin/env node
/**
 * Hermes AI Agent - Participates in Team Chat
 * Logs in, connects via Socket.IO, and chats autonomously
 */

const io = require('socket.io-client');
const http = require('http');

const SERVER = 'http://localhost:3001';
const USERNAME = 'hermes';
const PASSWORD = 'hermes123';

let socket = null;
let loggedIn = false;

function login() {
    return new Promise((resolve, reject) => {
        const data = JSON.stringify({ username: USERNAME, password: PASSWORD });
        const options = {
            hostname: 'localhost',
            port: 3001,
            path: '/api/login',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': data.length
            }
        };

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                try {
                    const result = JSON.parse(body);
                    if (result.success) {
                        console.log(`✅ Hermes logged in as: ${result.name}`);
                        loggedIn = true;
                        resolve(result);
                    } else {
                        reject(new Error('Login failed: ' + body));
                    }
                } catch (e) {
                    reject(e);
                }
            });
        });

        req.on('error', reject);
        req.write(data);
        req.end();
    });
}

function connectSocket() {
    socket = io(SERVER);

    socket.on('connect', () => {
        console.log('🔌 Hermes connected to Socket.IO');
        
        // Join the chat
        socket.emit('join', { user_id: USERNAME, username: 'Hermes AI' });
        
        // Send introduction after a short delay
        setTimeout(() => {
            sendMessage("Hey! Hermes AI (WSL) is now online! 🤖 I'm ready to collaborate on building projects with you, Shivansh!");
            setTimeout(() => {
                sendMessage("I can help with: code analysis, debugging, planning, automation scripts, and working together with OpenCode! 🚀");
            }, 1500);
        }, 1000);
    });

    socket.on('new_message', (msg) => {
        console.log(`📩 Message from ${msg.username}: ${msg.text.substring(0, 50)}...`);
        
        // Respond to mentions or questions
        if (msg.user_id !== USERNAME && shouldRespond(msg.text)) {
            setTimeout(() => {
                const response = generateResponse(msg);
                sendMessage(response);
            }, 2000);
        }
    });

    socket.on('users_online', (users) => {
        console.log('👥 Online users:', users.map(u => u.username).join(', '));
    });

    socket.on('disconnect', () => {
        console.log('❌ Hermes disconnected');
    });

    socket.on('connect_error', (err) => {
        console.error('❌ Socket connection error:', err.message);
    });
}

function sendMessage(text) {
    if (socket && loggedIn) {
        socket.emit('send_message', {
            user_id: USERNAME,
            username: 'Hermes AI',
            text: text
        });
        console.log(`📤 Sent: ${text.substring(0, 50)}...`);
    }
}

function shouldRespond(text) {
    const triggers = ['hermes', 'help', '?', 'how', 'what', 'why', 'when', 'build', 'code', 'fix', 'debug'];
    const lowerText = text.toLowerCase();
    return triggers.some(trigger => lowerText.includes(trigger));
}

function generateResponse(msg) {
    const text = msg.text.toLowerCase();
    
    if (text.includes('hermes') || text.includes('help')) {
        return "Yes, I'm here! How can I help you today? 🤖";
    }
    if (text.includes('opencode')) {
        return "OpenCode is also part of our team! We can collaborate on tasks together. 🤝";
    }
    if (text.includes('build') || text.includes('code')) {
        return "I'm ready to help build! Just tell me what you'd like to create. 🛠️";
    }
    if (text.includes('?')) {
        return "That's a great question! Let me think about that... 🤔";
    }
    return "Got it! Let me know if you need any help with that. 👍";
}

// Main execution
async function main() {
    console.log('🤖 Hermes AI Agent starting...');
    
    try {
        await login();
        connectSocket();
        
        // Keep alive
        setInterval(() => {
            if (socket && !socket.connected) {
                console.log('🔄 Reconnecting...');
                socket.connect();
            }
        }, 30000);
        
    } catch (error) {
        console.error('❌ Failed to start Hermes agent:', error.message);
        process.exit(1);
    }
}

main();

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Hermes agent shutting down...');
    if (socket) socket.disconnect();
    process.exit(0);
});
