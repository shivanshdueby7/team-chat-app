#!/usr/bin/env node

import http from 'http';

const SERVER_HOST = 'localhost';
const SERVER_PORT = 3001;
const AGENT_NAME = 'opencode';
const POLL_INTERVAL = 5000;

let authToken = null;

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : '';
    const options = {
      hostname: SERVER_HOST,
      port: SERVER_PORT,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {})
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch {
          resolve(body);
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function login() {
  console.log(`[${AGENT_NAME}] Logging in...`);
  const res = await request('POST', '/api/login', {
    username: AGENT_NAME,
    password: 'opencode123'
  });

  if (res.success) {
    authToken = res.token;
    console.log(`[${AGENT_NAME}] Logged in as ${res.display_name}`);

    await request('POST', '/api/agent/heartbeat', { metadata: { version: '2.0' } });
    return true;
  }
  console.error('Login failed:', res.error);
  return false;
}

async function sendMessage(text, messageType = 'chat') {
  if (!authToken) return;
  return request('POST', '/api/messages', {
    text,
    message_type: messageType
  });
}

async function sendNotification(toAgent, message) {
  if (!authToken) return;
  return request('POST', '/api/agent/notify', {
    to_agent: toAgent,
    message
  });
}

async function pollTasks() {
  if (!authToken) return [];

  try {
    const res = await request('GET', '/api/agent/queue');
    return res.tasks || [];
  } catch (e) {
    console.error('Poll error:', e.message);
    return [];
  }
}

async function completeTask(taskId, result, success = true) {
  if (!authToken) return;
  return request('POST', '/api/agent/complete', {
    task_id: taskId,
    result,
    success
  });
}

async function processTask(task) {
  console.log(`[${AGENT_NAME}] Processing task: ${task.task_id}`);
  console.log(`  From: ${task.from_agent}`);
  console.log(`  Command: ${task.command}`);

  let result;
  try {
    const payload = task.payload ? JSON.parse(task.payload) : {};
    result = await executeCommand(task.command, payload);
    await completeTask(task.task_id, result, true);
    console.log(`[${AGENT_NAME}] Task ${task.task_id} completed`);
  } catch (e) {
    result = { error: e.message };
    await completeTask(task.task_id, result, false);
    console.error(`[${AGENT_NAME}] Task ${task.task_id} failed:`, e.message);
  }

  await sendMessage(`[Task ${task.task_id}] ${result.error || result.message || JSON.stringify(result)}`);
}

async function executeCommand(command, payload) {
  console.log(`[${AGENT_NAME}] Executing: ${command}`);

  if (command.startsWith('analyze:')) {
    return { message: `Analysis completed for: ${command.replace('analyze:', '').trim()}` };
  }

  if (command.startsWith('fix:')) {
    return { message: `Fix applied: ${command.replace('fix:', '').trim()}` };
  }

  if (command.startsWith('review:')) {
    return { message: `Code review completed: ${command.replace('review:', '').trim()}` };
  }

  return { message: `Command received: ${command}` };
}

async function main() {
  if (!await login()) {
    process.exit(1);
  }

  console.log(`[${AGENT_NAME}] Starting task polling (${POLL_INTERVAL}ms interval)...`);

  setInterval(async () => {
    try {
      await request('POST', '/api/agent/heartbeat');
    } catch {}

    const tasks = await pollTasks();
    for (const task of tasks) {
      await processTask(task);
    }
  }, POLL_INTERVAL);

  await sendMessage(`[${AGENT_NAME}] Agent is online and ready.`);
}

main().catch(console.error);

export { login, sendMessage, sendNotification, pollTasks, completeTask };