#!/usr/bin/env node
/**
 * 🚀 AI TEAM GATEWAY (REAL AGENTS)
 * Starts: Server → Real Hermes Bridge → Real OpenCode Bridge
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
  console.log('  🤖  AI TEAM GATEWAY v4.0 (REAL AGENTS)');
  console.log('  Connecting physical CLI agents to Chat UI');
  console.log('═'.repeat(60) + '\n');

  log('🌐', 'Starting chat server...');
  const server = launchProcess('Server', '🌐', 'backend/server.js');

  log('⏳', 'Waiting for server...');
  await waitForServer(PORT);
  log('✅', `Server live at http://localhost:${PORT}`);

  setTimeout(() => {
    log('🧠', 'Launching Real Hermes Bridge...');
    launchProcess('HermesBridge', '🧠', 'real-hermes-bridge.js');
  }, 2000);

  setTimeout(() => {
    log('💻', 'Launching Real OpenCode Bridge...');
    launchProcess('OpenCodeBridge', '💻', 'real-opencode-bridge.js');
  }, 4000);

  console.log('\n' + '─'.repeat(60));
  log('🎯', `Open http://localhost:${PORT} in your browser`);
  log('🎯', 'Type "@hermes <prompt>" or "@opencode <prompt>" in chat!');
  console.log('─'.repeat(60) + '\n');

  process.on('SIGINT', () => { server.kill(); process.exit(0); });
}

main().catch(e => { log('❌', e.message); process.exit(1); });
