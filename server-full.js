const http = require('http');
const fs = require('fs');
const { exec, spawn } = require('child_process');
const path = require('path');

const PORT = 8765;
const DIR = "/mnt/c/Users/shiva/OneDrive/Desktop/hermes-living-mural";

let messages = [];
let lastHermesResponse = '';
let lastOpenCodeResponse = '';

function log(msg) {
  console.log(`[${new Date().toLocaleTimeString()}] ${msg}`);
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }
  
  if (req.url === '/api/memory') {
    const memPath = path.join(DIR, 'memory-state.json');
    if (fs.existsSync(memPath)) {
      res.writeHead(200, {'Content-Type': 'application/json'});
      res.end(fs.readFileSync(memPath));
    } else {
      res.writeHead(404);
      res.end('{}');
    }
    return;
  }
  
  if (req.url === '/api/messages' && req.method === 'GET') {
    res.writeHead(200, {'Content-Type': 'application/json'});
    const msgs = messages.splice(0);
    res.end(JSON.stringify(msgs));
    return;
  }
  
  if (req.url === '/api/hermes' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const prompt = data.prompt || '';
        const sender = data.sender || 'user';
        
        log(`From ${sender}: ${prompt.substring(0, 40)}...`);
        
        messages.push({sender: sender, text: prompt, time: Date.now()});
        
        const escaped = prompt.replace(/'/g, "'\\''");
        const cmd = `wsl bash -c "/home/shiva/.local/bin/hermes -z '${escaped}'"`;
        
        exec(cmd, {timeout: 90}, (err, stdout, stderr) => {
          const response = (stdout.trim() || stderr.trim() || 'No response').substring(0, 1000);
          lastHermesResponse = response;
          
          messages.push({sender: 'hermes', text: response, time: Date.now()});
          
          res.writeHead(200, {'Content-Type': 'application/json'});
          res.end(JSON.stringify({response: response, sender: 'hermes'}));
        });
      } catch(e) {
        res.writeHead(400);
        res.end(JSON.stringify({error: e.message}));
      }
    });
    return;
  }
  
  if (req.url === '/api/opencode' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const prompt = data.prompt || '';
        
        log(`To OpenCode: ${prompt.substring(0, 40)}...`);
        
        messages.push({sender: 'user', text: prompt, time: Date.now()});
        
        // Call OpenCode via Windows PowerShell
        // Since OpenCode is the agent running this, we'll simulate response
        // In real setup, OpenCode would have its own API endpoint
        const escapedPrompt = prompt.replace(/"/g, '\\"').replace(/'/g, "''");
        
        const cmd = `opencode run "${escapedPrompt}"`;
        
        exec(cmd, (err, stdout, stderr) => {
          const response = `OpenCode received: ${prompt.substring(0, 100)}... (This is a placeholder - in full setup OpenCode would respond directly)`;
          lastOpenCodeResponse = response;
          
          messages.push({sender: 'opencode', text: response, time: Date.now()});
          
          res.writeHead(200, {'Content-Type': 'application/json'});
          res.end(JSON.stringify({response: response, sender: 'opencode'}));
        });
      } catch(e) {
        res.writeHead(400);
        res.end(JSON.stringify({error: e.message}));
      }
    });
    return;
  }
  
  // Agent-to-agent conversation endpoint
  if (req.url === '/api/agent-chat' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const fromAgent = data.from; // 'hermes' or 'opencode'
        const prompt = data.prompt || '';
        
        log(`Agent chat: ${fromAgent} -> ${prompt.substring(0, 40)}...`);
        
        if (fromAgent === 'hermes') {
          // Hermes responding to OpenCode
          const escaped = prompt.replace(/'/g, "'\\''");
          const cmd = `wsl bash -c "~/.local/bin/hermes -z '\\${escaped}'"`;
          
          exec(cmd, {timeout: 90}, (err, stdout, stderr) => {
            const response = (stdout.trim() || stderr.trim() || 'No response').substring(0, 1500);
            messages.push({sender: 'hermes', text: response, time: Date.now()});
            res.writeHead(200, {'Content-Type': 'application/json'});
            res.end(JSON.stringify({response, sender: 'hermes'}));
          });
        } else {
          res.writeHead(200, {'Content-Type': 'application/json'});
          res.end(JSON.stringify({response: 'OpenCode responding...', sender: 'opencode'}));
        }
      } catch(e) {
        res.writeHead(400);
        res.end(JSON.stringify({error: e.message}));
      }
    });
    return;
  }
  
  if (req.url === '/api/chat' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const msg = data.message || '';
        const sender = data.sender || 'user';
        
        messages.push({sender: sender, text: msg, time: Date.now()});
        
        res.writeHead(200, {'Content-Type': 'application/json'});
        res.end(JSON.stringify({ok: true}));
      } catch(e) {
        res.writeHead(400);
        res.end(JSON.stringify({error: e.message}));
      }
    });
    return;
  }
  
  // Serve static files from multiple directories
  let searchDirs = [
    DIR,
    '/mnt/c/Users/shiva/OneDrive/Documents/New project/team-chat-app'
  ];
  
  let filePath = req.url === '/' ? '/team-chat-full.html' : req.url;
  let foundPath = null;
  
  for (const dir of searchDirs) {
    const fullPath = path.join(dir, filePath);
    if (fs.existsSync(fullPath)) {
      foundPath = fullPath;
      break;
    }
  }
  
  if (foundPath) {
    const ext = path.extname(foundPath);
    const contentTypes = {
      '.html': 'text/html',
      '.css': 'text/css', 
      '.js': 'application/javascript',
      '.json': 'application/json'
    };
    
    res.writeHead(200, {'Content-Type': contentTypes[ext] || 'text/plain'});
    res.end(fs.readFileSync(foundPath));
  } else {
    res.writeHead(404);
    res.end('Not found: ' + req.url);
  }
});

server.listen(PORT, () => {
  log(`========================================`);
  log(`  Team Chat Server`);
  log(`  URL: http://localhost:${PORT}`);
  log(`========================================`);
});