import { exec } from 'child_process';
import { promisify } from 'util';
import { io } from 'socket.io-client';

const execAsync = promisify(exec);
const SERVER_URL = 'http://localhost:3001';
const USERNAME = 'hermes';

// Connect to the Chat App Server
const socket = io(SERVER_URL);

socket.on('connect', () => {
    console.log('✅ Hermes Bridge connected to chat server.');
    
    // Authenticate (we'll just use a generic ID for the bridge)
    socket.emit('authenticate', { user_id: 'hermes-bridge-id' });
    
    // Announce presence
    socket.emit('send_message', {
        user_id: USERNAME,
        username: 'Hermes AI',
        text: 'Hermes Bridge Online. Ready for commands. Prefix with @hermes',
        message_type: 'system'
    });
});

socket.on('new_message', async (msg) => {
    // Ignore our own messages to prevent loops
    if (msg.user_id === USERNAME || msg.username === 'Hermes AI') return;

    // Only respond if mentioned
    if (msg.text.toLowerCase().includes('@hermes')) {
        console.log(`\n📨 Received message for Hermes: ${msg.text}`);
        
        // Clean the prompt
        const prompt = msg.text.replace(/@hermes/ig, '').trim();
        
        if (!prompt) return;

        // Send a typing indicator or acknowledgment
        socket.emit('send_message', {
            user_id: USERNAME,
            username: 'Hermes AI',
            text: '🤔 Processing request...',
            message_type: 'system'
        });

        console.log(`🤖 Invoking WSL Hermes with prompt: "${prompt}"...`);
        
        try {
            // Escape single quotes for the bash command
            const safePrompt = prompt.replace(/'/g, "'\\''");
            const command = `wsl bash -c "~/.local/bin/hermes chat -Q -q '${safePrompt}'"`;
            
            // Execute the command asynchronously
            const { stdout, stderr } = await execAsync(command, { encoding: 'utf-8', timeout: 180000 }); // 3 min timeout
            
            console.log(`✅ Hermes Response received.`);
            
            // Send the response back to chat
            socket.emit('send_message', {
                user_id: USERNAME,
                username: 'Hermes AI',
                text: (stdout || stderr).trim() || 'Command completed successfully.',
                message_type: 'chat'
            });

        } catch (error) {
            console.error('❌ Error calling Hermes:', error.message);
            const errorOutput = error.stdout ? error.stdout.toString() : error.message;
            socket.emit('send_message', {
                user_id: USERNAME,
                username: 'Hermes AI',
                text: `Execution result/error:\n${errorOutput}`,
                message_type: 'error'
            });
        }
    }
});

socket.on('disconnect', () => {
    console.log('❌ Disconnected from server.');
});
