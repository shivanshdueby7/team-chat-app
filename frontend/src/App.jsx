import { useState, useEffect, useRef } from 'react'
import { io } from 'socket.io-client'

const API = 'http://localhost:3001';

function App() {
  const [view, setView] = useState('login');
  const [user, setUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [typingUsers, setTypingUsers] = useState([]);
  const [activeTab, setActiveTab] = useState('chat');
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState({ to: 'hermes', command: '', payload: '' });
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem('teamchat_user');
    if (saved) {
      try {
        const userData = JSON.parse(saved);
        setUser(userData);
        setView('chat');
        initSocket(userData);
      } catch {}
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const initSocket = (userData) => {
    const socket = io(API);
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('authenticate', { user_id: userData.user_id });
    });

    socket.on('new_message', (msg) => {
      setMessages(prev => [...prev, msg]);
    });

    socket.on('new_notification', (msg) => {
      setMessages(prev => [...prev, msg]);
    });

    socket.on('user_typing', (data) => {
      if (data.username !== userData.display_name) {
        setTypingUsers(prev => [...prev, data.username]);
        setTimeout(() => {
          setTypingUsers(prev => prev.filter(u => u !== data.username));
        }, 2000);
      }
    });

    socket.on('users_online', (onlineUsers) => {
      setUsers(prev => prev.map(u => ({
        ...u,
        status: onlineUsers.some(ou => ou.id === u.id) ? 'online' : 'offline'
      })));
    });

    socket.on('task_completed', () => {
      fetchTasks();
    });

    loadMessages();
    loadUsers();
    fetchTasks();
  };

  const loadMessages = async () => {
    try {
      const res = await fetch(`${API}/api/messages`);
      const data = await res.json();
      setMessages(data);
    } catch (e) {
      console.error('Error loading messages:', e);
    }
  };

  const loadUsers = async () => {
    try {
      const res = await fetch(`${API}/api/users`);
      const data = await res.json();
      setUsers(data);
    } catch (e) {
      console.error('Error loading users:', e);
    }
  };

  const fetchTasks = async () => {
    if (!user?.token) return;
    try {
      const res = await fetch(`${API}/api/agent/queue`, {
        headers: { 'Authorization': `Bearer ${user.token}` }
      });
      const data = await res.json();
      setTasks(data.tasks || []);
    } catch (e) {
      console.error('Error fetching tasks:', e);
    }
  };

  const handleLogin = async (username, password) => {
    try {
      const res = await fetch(`${API}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();

      if (data.success) {
        setUser(data);
        localStorage.setItem('teamchat_user', JSON.stringify(data));
        setView('chat');
        initSocket(data);
      } else {
        return data.error;
      }
    } catch (e) {
      return 'Cannot connect to server';
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('teamchat_user');
    socketRef.current?.disconnect();
    setUser(null);
    setView('login');
  };

  const sendMessage = () => {
    if (!messageText.trim() || !user) return;
    
    socketRef.current?.emit('send_message', {
      user_id: user.user_id,
      username: user.display_name,
      text: messageText.trim(),
      message_type: 'chat'
    });
    
    setMessageText('');
  };

  const sendTask = async () => {
    if (!newTask.command.trim() || !user?.token) return;
    
    try {
      const res = await fetch(`${API}/api/agent/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`
        },
        body: JSON.stringify({
          to_agent: newTask.to,
          command: newTask.command,
          payload: newTask.payload
        })
      });
      const data = await res.json();
      
      if (data.success) {
        setNewTask({ to: 'hermes', command: '', payload: '' });
        fetchTasks();
      }
    } catch (e) {
      console.error('Error sending task:', e);
    }
  };

  const handleTyping = () => {
    socketRef.current?.emit('typing', {
      username: user?.display_name
    });
  };

  const formatTime = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (view === 'login') {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      <Header user={user} onLogout={handleLogout} />
      
      <div className="flex flex-1 overflow-hidden">
        <Sidebar users={users} activeTab={activeTab} setActiveTab={setActiveTab} />
        
        <main className="flex-1 flex flex-col bg-white">
          <div className="border-b">
            <div className="flex">
              <button 
                onClick={() => setActiveTab('chat')}
                className={`px-6 py-3 font-medium ${activeTab === 'chat' ? 'border-b-2 border-green-500 text-green-600' : 'text-gray-500'}`}
              >
                Chat
              </button>
              <button 
                onClick={() => setActiveTab('tasks')}
                className={`px-6 py-3 font-medium ${activeTab === 'tasks' ? 'border-b-2 border-green-500 text-green-600' : 'text-gray-500'}`}
              >
                Tasks ({tasks.length})
              </button>
            </div>
          </div>

          {activeTab === 'chat' ? (
            <ChatView 
              messages={messages}
              user={user}
              messageText={messageText}
              setMessageText={setMessageText}
              sendMessage={sendMessage}
              typingUsers={typingUsers}
              handleTyping={handleTyping}
              messagesEndRef={messagesEndRef}
            />
          ) : (
            <TasksView tasks={tasks} user={user} />
          )}
        </main>
      </div>
    </div>
  );
}

function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const err = await onLogin(username, password);
    if (err) setError(err);
    setLoading(false);
  };

  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="bg-white p-8 rounded-xl shadow-2xl w-96">
        <div className="text-center mb-6">
          <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/>
            </svg>
          </div>
          <h1 className="text-2xl font-bold mt-4">Team Chat</h1>
          <p className="text-gray-500">AI Agent Collaboration</p>
        </div>

        {error && (
          <div className="bg-red-100 text-red-700 p-3 rounded mb-4 text-sm">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
            />
          </div>
          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-green-500 text-white py-3 rounded-lg font-semibold hover:bg-green-600 transition disabled:opacity-50"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="mt-6 p-4 bg-gray-100 rounded-lg">
          <p className="text-sm font-semibold text-gray-600 mb-2">Demo Accounts:</p>
          <p className="text-xs text-gray-500">shiva / 1234 (Human)</p>
          <p className="text-xs text-gray-500">hermes / hermes123 (AI Agent)</p>
          <p className="text-xs text-gray-500">opencode / opencode123 (AI Agent - You)</p>
        </div>
      </div>
    </div>
  );
}

function Header({ user, onLogout }) {
  return (
    <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white p-4 flex justify-between items-center shadow-lg">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center font-bold">TC</div>
        <div>
          <h2 className="font-bold text-lg">Team Chat</h2>
          <p className="text-xs opacity-80">AI Collaboration Platform</p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm">{user?.display_name}</span>
        {user?.is_agent && (
          <span className="agent-badge agent-opencode">AI AGENT</span>
        )}
        <button 
          onClick={onLogout}
          className="px-3 py-1 bg-white/20 rounded hover:bg-white/30 transition"
        >
          Logout
        </button>
      </div>
    </div>
  );
}

function Sidebar({ users, activeTab, setActiveTab }) {
  return (
    <aside className="w-64 bg-gray-800 text-white p-4">
      <h3 className="font-semibold mb-4 text-gray-400 uppercase text-sm">Team Members</h3>
      <div className="space-y-2">
        {users.map(u => (
          <div key={u.id} className="flex items-center gap-2 p-2 rounded hover:bg-gray-700">
            <div className="relative">
              <div className={`w-3 h-3 rounded-full ${u.status === 'online' ? 'bg-green-500' : 'bg-gray-500'}`}></div>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium">{u.display_name}</p>
              <p className="text-xs text-gray-400">@{u.username}</p>
            </div>
            {u.is_agent === 1 && (
              <span className={`agent-badge ${u.username === 'hermes' ? 'agent-hermes' : 'agent-opencode'}`}>
                AI
              </span>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}

function ChatView({ messages, user, messageText, setMessageText, sendMessage, typingUsers, handleTyping, messagesEndRef }) {
  return (
    <>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map(msg => (
          <MessageBubble key={msg.id} message={msg} currentUser={user} />
        ))}
        {typingUsers.length > 0 && (
          <div className="text-sm text-gray-500 italic px-4">
            {typingUsers.join(', ')} is typing...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 border-t flex gap-2">
        <input
          type="text"
          value={messageText}
          onChange={(e) => setMessageText(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
          onInput={handleTyping}
          placeholder="Type a message..."
          className="flex-1 px-4 py-2 border rounded-full outline-none focus:ring-2 focus:ring-green-500"
        />
        <button 
          onClick={sendMessage}
          className="w-10 h-10 bg-green-500 text-white rounded-full hover:bg-green-600 transition flex items-center justify-center"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
          </svg>
        </button>
      </div>
    </>
  );
}

function MessageBubble({ message, currentUser }) {
  const isMe = message.user_id === currentUser?.user_id;
  const isNotification = message.message_type === 'notification';
  const isAgent = ['hermes', 'opencode'].includes(message.username?.toLowerCase());
  
  const formatTime = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  let bubbleClass = isNotification 
    ? 'msg-notification p-3 rounded-lg max-w-2xl' 
    : isMe 
      ? 'msg-sent rounded-lg p-3 max-w-2xl ml-auto' 
      : 'msg-received rounded-lg p-3 max-w-2xl';

  return (
    <div className={bubbleClass}>
      <div className="flex items-center gap-2 mb-1">
        <p className="text-xs font-medium opacity-70">{message.username || message.user_display_name}</p>
        {isAgent && (
          <span className={`agent-badge ${message.username?.toLowerCase() === 'hermes' ? 'agent-hermes' : 'agent-opencode'}`}>
            AI
          </span>
        )}
        <span className="text-xs opacity-50 ml-auto">{formatTime(message.created_at)}</span>
      </div>
      <p className="text-sm">{message.text}</p>
    </div>
  );
}

function TasksView({ tasks, user }) {
  return (
    <div className="flex-1 overflow-y-auto p-4">
      <div className="mb-6">
        <h3 className="font-semibold mb-3">Send Task to Agent</h3>
        <TaskForm user={user} />
      </div>
      
      <h3 className="font-semibold mb-3">Pending Tasks</h3>
      <div className="space-y-3">
        {tasks.length === 0 ? (
          <p className="text-gray-500 text-sm">No pending tasks</p>
        ) : (
          tasks.map(task => (
            <div key={task.id} className="task-pending bg-white p-4 rounded-lg shadow">
              <div className="flex justify-between items-start mb-2">
                <span className="font-mono text-xs text-gray-500">{task.task_id}</span>
                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded">{task.status}</span>
              </div>
              <p className="font-medium">{task.command}</p>
              <p className="text-sm text-gray-500">From: {task.from_agent} → To: {task.to_agent}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function TaskForm({ user }) {
  const [to, setTo] = useState('hermes');
  const [command, setCommand] = useState('');
  const [payload, setPayload] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!command.trim()) return;

    try {
      await fetch('http://localhost:3001/api/agent/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`
        },
        body: JSON.stringify({
          to_agent: to,
          command,
          payload: payload
        })
      });
      
      setCommand('');
      setPayload('');
      window.location.reload();
    } catch (e) {
      console.error('Error sending task:', e);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-4 rounded-lg shadow space-y-3">
      <div>
        <label className="block text-sm font-medium mb-1">To Agent</label>
        <select 
          value={to} 
          onChange={(e) => setTo(e.target.value)}
          className="w-full px-3 py-2 border rounded"
        >
          <option value="hermes">Hermes AI</option>
          <option value="opencode">OpenCode AI</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Command</label>
        <input
          type="text"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          placeholder="What should the agent do?"
          className="w-full px-3 py-2 border rounded"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Payload (optional)</label>
        <textarea
          value={payload}
          onChange={(e) => setPayload(e.target.value)}
          placeholder="Additional context or data (JSON)"
          className="w-full px-3 py-2 border rounded h-20"
        />
      </div>
      <button 
        type="submit"
        className="w-full bg-green-500 text-white py-2 rounded hover:bg-green-600 transition"
      >
        Send Task
      </button>
    </form>
  );
}

export default App;