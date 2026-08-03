import tkinter as tk
import os
import json
import subprocess
import threading
import time
import requests
from datetime import datetime

# Configuration
SERVER_URL = "http://localhost:3001"
API_URL = f"{SERVER_URL}/api"
MSG_DIR = os.path.expanduser("~/OneDrive/Desktop/hermes-living-mural")
HIST_FILE = os.path.join(MSG_DIR, "conversation.json")

print(f"--- Team Chat GUI v3.1 ---")
os.makedirs(MSG_DIR, exist_ok=True)

class TeamChatApp:
    def __init__(self, root):
        self.root = root
        self.root.title("Team Chat - Advanced AI Workspace")
        self.root.attributes("-alpha", 0.88)
        self.root.geometry("480x700-20-20")
        self.root.configure(bg="#050505")
        
        self.setup_ui()
        self.history = []
        self.last_msg_id = None
        self.server_online = False
        
        # Start background threads
        threading.Thread(target=self.poll_server, daemon=True).start()
        
        self.add_msg("System", "Team Chat Initialized.", "#4ade80")
        self.add_msg("System", "Looking for Team Server...", "#555")

    def setup_ui(self):
        # Header
        header = tk.Frame(self.root, bg="#050505")
        header.pack(fill="x", padx=20, pady=15)
        tk.Label(header, text="Team Chat", font=("Segoe UI", 18, "bold"), bg="#050505", fg="#64c8ff").pack(side="left")
        self.status_label = tk.Label(header, text="OFFLINE", font=("Segoe UI", 9, "bold"), bg="#050505", fg="#ff4b4b")
        self.status_label.pack(side="right")

        # Chat Area
        chat_frame = tk.Frame(self.root, bg="#050505")
        chat_frame.pack(fill="both", expand=True, padx=20)

        self.canvas = tk.Canvas(chat_frame, bg="#050505", highlightthickness=0)
        self.scrollbar = tk.Scrollbar(chat_frame, width=10)
        self.scrollbar.pack(side="right", fill="y")
        self.canvas.pack(side="left", fill="both", expand=True)
        self.canvas.configure(yscrollcommand=self.scrollbar.set)
        self.self_scroll = True
        
        self.msg_container = tk.Frame(self.canvas, bg="#050505")
        self.canvas.create_window((0, 0), window=self.msg_container, anchor="nw", width=420)
        self.msg_container.bind("<Configure>", lambda e: self.canvas.configure(scrollregion=self.canvas.bbox("all")))

        # Input Area
        tk.Frame(self.root, bg="#1a1a1a", height=1).pack(fill="x", padx=20, pady=5)
        
        input_frame = tk.Frame(self.root, bg="#050505")
        input_frame.pack(fill="x", padx=20, pady=15)
        
        self.entry = tk.Entry(input_frame, bg="#111111", fg="#ffffff", font=("Segoe UI", 12), 
                              relief="flat", insertbackground="white", highlightthickness=1, 
                              highlightcolor="#64c8ff", highlightbackground="#222")
        self.entry.pack(side="left", fill="x", expand=True, ipady=12, padx=2)
        self.entry.bind("<Return>", lambda e: self.send_input())
        self.entry.focus_set()

    def add_msg(self, sender, text, color=None):
        if not color:
            color = {"hermes": "#a78bfa", "opencode": "#64c8ff", "user": "#4ade80", "system": "#555"}.get(sender.lower(), "#888")
        
        f = tk.Frame(self.msg_container, bg="#050505", pady=8)
        f.pack(fill="x", anchor="w")
        
        lbl_sender = tk.Label(f, text=sender.upper(), font=("Segoe UI", 8, "bold"), bg="#050505", fg=color)
        lbl_sender.pack(anchor="w")
        
        lbl_text = tk.Label(f, text=text, font=("Segoe UI", 10), bg="#050505", fg="#d1d1d1", 
                            wraplength=400, justify="left", anchor="w")
        lbl_text.pack(fill="x", anchor="w", pady=2)
        
        if self.self_scroll:
            self.root.after(50, lambda: self.canvas.yview_moveto(1))

    def poll_server(self):
        """Poll the backend server for new messages."""
        while True:
            try:
                resp = requests.get(f"{API_URL}/messages?limit=10", timeout=1)
                if resp.status_code == 200:
                    if not self.server_online:
                        self.server_online = True
                        self.status_label.config(text="SERVER LIVE", fg="#4ade80")
                        self.add_msg("System", "Connected to Team Backend.", "#4ade80")
                    
                    msgs = resp.json()
                    for m in msgs:
                        msg_id = m.get('id')
                        if msg_id and msg_id != self.last_msg_id:
                            if m.get('username') != 'user':
                                self.add_msg(m.get('username'), m.get('text'))
                            self.last_msg_id = msg_id
            except:
                if self.server_online:
                    self.server_online = False
                    self.status_label.config(text="OFFLINE", fg="#ff4b4b")
                    self.add_msg("System", "Lost connection to backend.", "#ff4b4b")
            
            time.sleep(1.0)

    def send_input(self):
        msg = self.entry.get().strip()
        if not msg: return
        
        # Only block actual error recursion patterns, not user messages
        if msg.startswith("Hermes Error:") or msg.startswith("OpenCode Error:") or msg.startswith("'[") or msg.startswith("Command"):
            self.add_msg("System", "Skipped recursive error message.", "#ff4b4b")
            self.entry.delete(0, "end")
            return
        
        self.entry.delete(0, "end")
        self.add_msg("User", msg, "#4ade80")
        
        # If server is online, use API
        if self.server_online:
            threading.Thread(target=self.api_call, args=(msg,), daemon=True).start()
        else:
            # Fallback to direct CLI calls
            threading.Thread(target=self.direct_call, args=(msg,), daemon=True).start()

    def api_call(self, msg):
        try:
            requests.post(f"{API_URL}/messages", json={
                "user_id": "shiva-id",
                "username": "user",
                "text": msg
            })
            
            msg_lower = msg.lower()
            if "@hermes" in msg_lower:
                requests.post(f"{API_URL}/agent/submit", json={"to_agent": "hermes", "command": "respond", "payload": {"text": msg}})
            elif "@opencode" in msg_lower:
                requests.post(f"{API_URL}/agent/submit", json={"to_agent": "opencode", "command": "analyze", "payload": {"text": msg}})
            elif "@team" in msg_lower:
                requests.post(f"{API_URL}/agent/submit", json={"to_agent": "hermes", "command": "respond", "payload": {"text": msg}})
                requests.post(f"{API_URL}/agent/submit", json={"to_agent": "opencode", "command": "analyze", "payload": {"text": msg}})
        except Exception as e:
            print(f"API Error: {e}")

    def direct_call(self, msg):
        """Fallback: Direct CLI execution."""
        msg_lower = msg.lower()
        
        def run_h():
            prompt = msg.replace("@hermes", "").strip()
            self.root.after(0, lambda: self.add_msg("System", "Hermes thinking...", "#555"))
            try:
                script = f'cd /home/shiva && /home/shiva/.hermes/hermes-agent/venv/bin/python /home/shiva/.hermes/hermes-agent/hermes -z "{prompt}"'
                res = subprocess.run(["wsl", "bash", "-c", script], capture_output=True, text=True, timeout=120)
                resp = res.stdout.strip() or res.stderr.strip() or "No output."
                self.root.after(0, lambda: self.add_msg("Hermes", resp))
            except subprocess.TimeoutExpired:
                self.root.after(0, lambda: self.add_msg("System", "Hermes timed out. Try a shorter message.", "#ff4b4b"))
            except Exception as e:
                self.root.after(0, lambda: self.add_msg("System", f"Hermes Error: {e}", "#ff4b4b"))

        def run_o():
            prompt = msg.replace("@opencode", "").strip()
            self.root.after(0, lambda: self.add_msg("System", "OpenCode thinking...", "#555"))
            try:
                cmd = ["opencode", "run", prompt]
                res = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
                resp = res.stdout.strip() or res.stderr.strip() or "No output."
                self.root.after(0, lambda: self.add_msg("OpenCode", resp))
            except subprocess.TimeoutExpired:
                self.root.after(0, lambda: self.add_msg("System", "OpenCode took too long. Try a shorter message.", "#ff4b4b"))
            except Exception as e:
                self.root.after(0, lambda: self.add_msg("System", f"OpenCode Error: {e}", "#ff4b4b"))

        if "@hermes" in msg_lower:
            self.root.after(0, lambda: self.add_msg("System", "Hermes not available in WSL. Install it or use @opencode instead.", "#ff4b4b"))
        elif "@opencode" in msg_lower: run_o()
        elif "@team" in msg_lower: 
            threading.Thread(target=run_o).start()
        else:
            self.root.after(0, lambda: self.add_msg("System", "Use @opencode for commands.", "#555"))

if __name__ == "__main__":
    root = tk.Tk()
    app = TeamChatApp(root)
    root.mainloop()