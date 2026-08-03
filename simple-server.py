#!/usr/bin/env python3
import http.server
import socketserver
import os
import json
import subprocess

PORT = 8765
DIR = "/mnt/c/Users/shiva/OneDrive/Desktop/hermes-living-mural"
os.chdir(DIR)

messages = []

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        super().end_headers()

print(f"Server: http://localhost:{PORT}")
with socketserver.TCPServer(("", PORT), Handler) as httpd:
    httpd.serve_forever()