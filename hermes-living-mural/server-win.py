import http.server
import socketserver
import os
import json
import threading
import time
from datetime import datetime

PORT = 8765
DIR = r"C:\Users\shiva\OneDrive\Desktop\hermes-living-mural"

class MuralHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIR, **kwargs)
    
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()
    
    def do_GET(self):
        if self.path == '/memory.json':
            memory_file = os.path.join(DIR, 'memory-state.json')
            if os.path.exists(memory_file):
                with open(memory_file) as f:
                    self.send_response(200)
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(f.read().encode())
            else:
                self.send_response(404)
                self.end_headers()
        else:
            super().do_GET()

def update_memory():
    writer = os.path.join(DIR, 'memory_writer.py')
    while True:
        try:
            if os.path.exists(writer):
                os.system(f'python3 {writer} >nul 2>&1')
        except:
            pass
        time.sleep(5)

print(f"🧠 Living Memory Server")
print(f"   URL: http://localhost:{PORT}")
print(f"   Open http://localhost:{PORT}/ in your browser")

threading.Thread(target=update_memory, daemon=True).start()

with socketserver.TCPServer(("", PORT), MuralHandler) as httpd:
    httpd.serve_forever()