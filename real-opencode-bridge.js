import { exec } from 'child_process';
import { promisify } from 'util';
import { io } from 'socket.io-client';

const execAsync = promisify(exec);
const SERVER_URL = 'http://localhost:3001';
const USERNAME = 'opencode';

// Connect to the Chat App Server
const socket = io(SERVER_URL);

socket.on('connect', () => {
    console.log('✅ OpenCode Bridge connected to chat server.');

    // Authenticate
    socket.emit('authenticate', { user_id: 'opencode-bridge-id' });

    // Announce presence
    socket.emit('send_message', {
        user_id: USERNAME,
        username: 'OpenCode AI',
        text: 'OpenCode Bridge Online. Ready for commands. Prefix with @opencode',
        message_type: 'system'
    });
});

socket.on('new_message', async (msg) => {
    // Ignore our own messages to prevent loops
    if (msg.user_id === USERNAME || msg.username === 'OpenCode AI') return;

    // Only respond if mentioned
    if (msg.text.toLowerCase().includes('@opencode')) {
        console.log(`\n📨 Received message for OpenCode: ${msg.text}`);

        // Clean the prompt
        const prompt = msg.text.replace(/@opencode/ig, '').trim();

        if (!prompt) return;

        // Send a typing indicator or acknowledgment
        socket.emit('send_message', {
            user_id: USERNAME,
            username: 'OpenCode AI',
            text: '🤔 Analyzing codebase and processing...',
            message_type: 'system'
        });

        console.log(`🤖 Invoking OpenCode CLI with prompt: "${prompt}"...`);

        try {
            const safePrompt = prompt.replace(/"/g, '""');
            const command = `powershell -Command "opencode run \\"${safePrompt}\\""`;

            // Execute the command asynchronously
            const { stdout, stderr } = await execAsync(command, { encoding: 'utf-8', timeout: 180000 }); // 3 min timeout

            console.log(`✅ OpenCode Response received.`);

            // Send the response back to chat
            socket.emit('send_message', {
                user_id: USERNAME,
                username: 'OpenCode AI',
                text: (stdout || stderr).trim() || 'Command completed successfully.',
                message_type: 'chat'
            });

        } catch (error) {
            console.error('❌ Error calling OpenCode:', error.message);
            const errorOutput = error.stdout ? error.stdout.toString() : error.message;
            socket.emit('send_message', {
                user_id: USERNAME,
                username: 'OpenCode AI',
                text: `Execution result/error:\n${errorOutput}`,
                message_type: 'error'
            });
        }
    }
});

socket.on('disconnect', () => {
    console.log('❌ Disconnected from server.');
});
