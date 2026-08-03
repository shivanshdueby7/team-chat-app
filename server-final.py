#!/usr/bin/env python3
import http.server
import socketserver
import os
import json
import subprocess
import urllib.parse

PORT = 8765
DIR = "/mnt/c/Users/shiva/OneDrive/Desktop/hermes-living-mural"
os.chdir(DIR)

messages = []

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        super().end_headers()
    
    def do_GET(self):
        if self.path == '/api/messages':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            global messages
            msgs = messages[:]
            messages = []
            self.wfile.write(json.dumps(msgs).encode())
        else:
            super().do_GET()
    
    def do_POST(self):
        if self.path == '/api/hermes':
            length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(length).decode()
            data = json.loads(body)
            prompt = data.get('prompt', '')
            
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            
            try:
                escaped = prompt.replace("'", "'\\''")
                cmd = f"wsl bash -c '~/.local/bin/hermes -z '{escaped}''"
                result = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=90)
                response = (result.stdout.strip() or result.stderr.strip() or 'No response')[:1000]
                
                global messages
                messages.append({'sender': 'hermes', 'text': response})
                self.wfile.write(json.dumps({'response': response}).encode())
            except Exception as e:
                self.wfile.write(json.dumps({'error': str(e)}).encode())
        
        elif self.path == '/api/opencode':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'response': 'OpenCode placeholder'}).encode())
        
        else:
            self.send_response(404)
            self.end_headers()

print(f"Server: http://localhost:{PORT}")
with socketserver.TCPServer(("", PORT), Handler) as httpd:
    httpd.serve_forever()