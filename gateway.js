#!/usr/bin/env node
/**
 * 🚀 AI TEAM GATEWAY — Single launcher for the entire platform
 * Starts: Server → Hermes AI → OpenCode AI
 */
import { spawn } from 'child_process';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3001;

const log = (icon, msg) => console.log(`${icon} [${new Date().toLocaleTimeString()}] ${msg}`);

function waitForServer(port, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const check = () => {
      const req = http.get(`http://localhost:${port}/api/users`, (res) => {
        let body = '';
        res.on('data', c => body += c);
        res.on('end', () => resolve());
      });
      req.on('error', () => {
        if (Date.now() - start > timeout) reject(new Error('Server timeout'));
        else setTimeout(check, 500);
      });
    };
    check();
  });
}

function launchProcess(label, icon, script) {
  const proc = spawn('node', [script], { cwd: __dirname, stdio: ['ignore', 'pipe', 'pipe'] });
  proc.stdout.on('data', d => d.toString().trim().split('\n').forEach(l => l && log(icon, `[${label}] ${l}`)));
  proc.stderr.on('data', d => d.toString().trim().split('\n').forEach(l => l && log('⚠️', `[${label}] ${l}`)));
  proc.on('exit', code => log('❌', `[${label}] exited with code ${code}`));
  return proc;
}

async function main() {
  console.log('\n' + '═'.repeat(60));
  console.log('  🤖  AI TEAM GATEWAY v3.0');
  console.log('  Autonomous AI Collaboration Platform');
  console.log('═'.repeat(60) + '\n');

  // 1. Start server
  log('🌐', 'Starting chat server...');
  const server = launchProcess('Server', '🌐', 'backend/server.js');

  // 2. Wait for server
  log('⏳', 'Waiting for server...');
  await waitForServer(PORT);
  log('✅', `Server live at http://localhost:${PORT}`);

  // 3. Start Hermes after 2s
  setTimeout(() => {
    log('🧠', 'Launching Hermes AI...');
    launchProcess('Hermes', '🧠', 'agents/hermes-brain.js');
  }, 2000);

  // 4. Start OpenCode after 4s
  setTimeout(() => {
    log('💻', 'Launching OpenCode AI...');
    launchProcess('OpenCode', '💻', 'agents/opencode-brain.js');
  }, 4000);

  console.log('\n' + '─'.repeat(60));
  log('🎯', `Open http://localhost:${PORT} in your browser`);
  log('🎯', 'Login as: shiva / 1234');
  log('🎯', 'Both AI agents will auto-connect and start chatting!');
  console.log('─'.repeat(60) + '\n');

  // Keep alive
  process.on('SIGINT', () => { server.kill(); process.exit(0); });
}

main().catch(e => { log('❌', e.message); process.exit(1); });
