import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import initSqlJs from 'sql.js';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

const PORT = 3001;
const DATA_DIR = process.cwd();
const DB_PATH = path.join(DATA_DIR, 'chat.db');

app.use(cors());
app.use(express.json());

let db;
let dbInitSql;

async function initDB() {
  const SQL = await initSqlJs();

  let fileBuffer = null;
  if (fs.existsSync(DB_PATH)) {
    fileBuffer = fs.readFileSync(DB_PATH);
  }

  db = new SQL.Database(fileBuffer);
  dbInitSql = SQL;

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      display_name TEXT NOT NULL,
      is_agent INTEGER DEFAULT 0,
      api_key TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      username TEXT NOT NULL,
      text TEXT NOT NULL,
      message_type TEXT DEFAULT 'chat',
      reply_to TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS agent_tasks (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      from_agent TEXT NOT NULL,
      to_agent TEXT NOT NULL,
      command TEXT NOT NULL,
      payload TEXT,
      status TEXT DEFAULT 'pending',
      result TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      completed_at TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS agent_status (
      agent_id TEXT PRIMARY KEY,
      status TEXT DEFAULT 'offline',
      last_seen TEXT,
      metadata TEXT
    )
  `);

  const userCount = db.exec('SELECT COUNT(*) as count FROM users')[0];
  if (userCount && userCount.values[0][0] === 0) {
    db.run('INSERT INTO users (id, username, password, display_name, is_agent) VALUES (?, ?, ?, ?, ?)',
      [uuidv4(), 'shiva', '1234', 'Shivansh Dubey', 0]);
    db.run('INSERT INTO users (id, username, password, display_name, is_agent) VALUES (?, ?, ?, ?, ?)',
      [uuidv4(), 'hermes', 'hermes123', 'Hermes AI', 1]);
    db.run('INSERT INTO users (id, username, password, display_name, is_agent) VALUES (?, ?, ?, ?, ?)',
      [uuidv4(), 'opencode', 'opencode123', 'OpenCode AI', 1]);
    console.log('Created default users');
  }

  saveDB();
  console.log('Database initialized');
}

function saveDB() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function validateAgent(apiKey) {
  if (!apiKey) return null;
  const result = db.exec('SELECT * FROM users WHERE api_key = ?', [apiKey]);
  if (result.length === 0 || result[0].values.length === 0) return null;
  const row = result[0].values[0];
  const cols = result[0].columns;
  const user = {};
  cols.forEach((c, i) => user[c] = row[i]);
  return user;
}

function queryAll(sql, params = []) {
  const result = db.exec(sql, params);
  if (result.length === 0) return [];
  const cols = result[0].columns;
  return result[0].values.map(row => {
    const obj = {};
    cols.forEach((c, i) => obj[c] = row[i]);
    return obj;
  });
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows[0] || null;
}

function run(sql, params = []) {
  db.run(sql, params);
  saveDB();
}

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = queryOne('SELECT * FROM users WHERE username = ? AND password = ?', [username, password]);
  
  if (!user) {
    return res.status(401).json({ success: false, error: 'Invalid credentials' });
  }

  const token = uuidv4();
  run('UPDATE users SET api_key = ? WHERE id = ?', [token, user.id]);

  res.json({
    success: true,
    user_id: user.id,
    username: user.username,
    display_name: user.display_name,
    is_agent: user.is_agent === 1,
    token
  });
});

app.post('/api/logout', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (token) {
    run('UPDATE users SET api_key = NULL WHERE api_key = ?', [token]);
  }
  res.json({ success: true });
});

app.get('/api/users', (req, res) => {
  const users = queryAll('SELECT id, username, display_name, is_agent FROM users');
  const statuses = queryAll('SELECT * FROM agent_status');
  const statusMap = {};
  statuses.forEach(s => { statusMap[s.agent_id] = s.status; });
  
  res.json(users.map(u => ({
    ...u,
    status: statusMap[u.id] || 'offline'
  })));
});

app.get('/api/messages', (req, res) => {
  const limit = parseInt(req.query.limit) || 100;
  const messages = queryAll(`
    SELECT m.*, u.display_name as user_display_name 
    FROM messages m 
    JOIN users u ON m.user_id = u.id 
    ORDER BY m.created_at DESC 
    LIMIT ?
  `, [limit]);
  res.json(messages.reverse());
});

app.post('/api/messages', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const user = validateAgent(token);
  
  let userId, username, messageType = 'chat';
  
  if (user) {
    userId = user.id;
    username = user.display_name;
  } else {
    userId = req.body.user_id;
    username = req.body.username;
    if (!userId || !username) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }

  if (req.body.message_type) messageType = req.body.message_type;

  const message = {
    id: uuidv4(),
    user_id: userId,
    username,
    text: req.body.text,
    message_type: messageType,
    created_at: new Date().toISOString()
  };

  run('INSERT INTO messages (id, user_id, username, text, message_type, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [message.id, message.user_id, message.username, message.text, message.message_type, message.created_at]);
  
  io.emit('new_message', message);
  res.json({ success: true, message });
});

app.get('/api/agent/queue', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const user = validateAgent(token);
  
  if (!user || !user.is_agent) {
    return res.status(401).json({ error: 'Agent authorization required' });
  }

  const tasks = queryAll(`
    SELECT * FROM agent_tasks 
    WHERE to_agent = ? AND status = 'pending' 
    ORDER BY created_at ASC
  `, [user.username]);

  res.json({ tasks });
});

app.post('/api/agent/submit', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const user = validateAgent(token);
  
  if (!user) {
    return res.status(401).json({ error: 'Authorization required' });
  }

  const { to_agent, command, payload } = req.body;
  const task = {
    id: uuidv4(),
    task_id: `TASK-${Date.now()}`,
    from_agent: user.username,
    to_agent,
    command,
    payload: JSON.stringify(payload || {}),
    status: 'pending',
    created_at: new Date().toISOString()
  };

  run(`
    INSERT INTO agent_tasks (id, task_id, from_agent, to_agent, command, payload, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [task.id, task.task_id, task.from_agent, task.to_agent, task.command, task.payload, task.status, task.created_at]);

  io.emit('new_task', task);
  res.json({ success: true, task });
});

app.post('/api/agent/complete', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const user = validateAgent(token);
  
  if (!user || !user.is_agent) {
    return res.status(401).json({ error: 'Agent authorization required' });
  }

  const { task_id, result, success } = req.body;
  const status = success ? 'completed' : 'failed';
  
  run(`
    UPDATE agent_tasks 
    SET status = ?, result = ?, completed_at = ? 
    WHERE task_id = ?
  `, [status, JSON.stringify(result), new Date().toISOString(), task_id]);

  io.emit('task_completed', { task_id, result, success });
  res.json({ success: true });
});

app.post('/api/agent/notify', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const user = validateAgent(token);
  
  if (!user) {
    return res.status(401).json({ error: 'Authorization required' });
  }

  const { to_agent, message } = req.body;
  
  const notification = {
    id: uuidv4(),
    user_id: user.id,
    username: user.display_name,
    text: message,
    message_type: 'notification',
    created_at: new Date().toISOString()
  };

  run('INSERT INTO messages (id, user_id, username, text, message_type, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [notification.id, notification.user_id, notification.username, notification.text, notification.message_type, notification.created_at]);

  io.emit('new_notification', notification);
  res.json({ success: true, notification });
});

app.post('/api/agent/heartbeat', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const user = validateAgent(token);
  
  if (!user || !user.is_agent) {
    return res.status(401).json({ error: 'Agent authorization required' });
  }

  run(`
    INSERT OR REPLACE INTO agent_status (agent_id, status, last_seen, metadata)
    VALUES (?, 'online', ?, ?)
  `, [user.id, new Date().toISOString(), JSON.stringify(req.body.metadata || {})]);

  io.emit('agent_status', { agent_id: user.id, status: 'online' });
  res.json({ success: true });
});

app.get('/api/agent/status', (req, res) => {
  const statuses = queryAll('SELECT * FROM agent_status');
  res.json(statuses);
});

app.get('/api/agent/tasks', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const user = validateAgent(token);
  
  if (!user) {
    return res.status(401).json({ error: 'Authorization required' });
  }

  const tasks = queryAll(`
    SELECT * FROM agent_tasks 
    WHERE from_agent = ? OR to_agent = ?
    ORDER BY created_at DESC
    LIMIT 50
  `, [user.username, user.username]);

  res.json({ tasks });
});

const connectedUsers = new Map();
const agentHeartbeats = new Map();

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.on('authenticate', (data) => {
    if (!data || !data.user_id) return;
    const user = queryOne('SELECT * FROM users WHERE id = ?', [data.user_id]);
    if (user) {
      connectedUsers.set(socket.id, { ...user, socket_id: socket.id });
      socket.user_id = user.id;
      socket.username = user.username;
      
      if (user.is_agent) {
        run('INSERT OR REPLACE INTO agent_status (agent_id, status, last_seen) VALUES (?, ?, ?)',
          [user.id, 'online', new Date().toISOString()]);
        
        agentHeartbeats.set(user.id, setInterval(() => {
          run('UPDATE agent_status SET last_seen = ? WHERE agent_id = ?',
            [new Date().toISOString(), user.id]);
        }, 30000));
      }
      
      io.emit('users_online', Array.from(connectedUsers.values()));
      io.emit('agent_status', { agent_id: user.id, status: 'online' });
    }
  });

  socket.on('send_message', (data) => {
    const message = {
      id: uuidv4(),
      user_id: data.user_id || socket.user_id,
      username: data.username || socket.username,
      text: data.text,
      message_type: data.message_type || 'chat',
      created_at: new Date().toISOString()
    };
    
    run('INSERT INTO messages (id, user_id, username, text, message_type, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [message.id, message.user_id, message.username, message.text, message.message_type, message.created_at]);
    
    io.emit('new_message', message);
  });

  socket.on('typing', (data) => {
    socket.broadcast.emit('user_typing', data);
  });

  socket.on('disconnect', () => {
    if (socket.user_id) {
      const user = connectedUsers.get(socket.id);
      connectedUsers.delete(socket.id);
      
      if (user?.is_agent) {
        clearInterval(agentHeartbeats.get(socket.user_id));
        run('UPDATE agent_status SET status = ? WHERE agent_id = ?',
          ['offline', socket.user_id]);
        io.emit('agent_status', { agent_id: socket.user_id, status: 'offline' });
      }
      
      io.emit('users_online', Array.from(connectedUsers.values()));
    }
    console.log('Client disconnected:', socket.id);
  });
});

app.use(express.static(path.join(DATA_DIR, 'frontend', 'dist')));

app.get('*', (req, res) => {
  res.sendFile(path.join(DATA_DIR, 'frontend', 'dist', 'index.html'));
});

initDB().then(() => {
  server.listen(PORT, () => {
    console.log(`Team Chat Server: http://localhost:${PORT}`);
    console.log('API: http://localhost:${PORT}/api/*');
    console.log('Users: shiva/1234, hermes/hermes123, opencode/opencode123');
  });
});