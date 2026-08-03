import tkinter as tk
import os
import json
import subprocess
import threading
import time
from datetime import datetime

# Path for shared message file
MSG_FILE = "C:/Users/shiva/OneDrive/Desktop/hermes-living-mural/team-messages.json"

def read_msgs():
    try:
        if os.path.exists(MSG_FILE):
            with open(MSG_FILE, "r", encoding="utf-8", errors="replace") as f:
                return json.load(f)
    except Exception as e:
        print(f"Read Error: {e}")
    return []

def write_msgs(msgs):
    try:
        os.makedirs(os.path.dirname(MSG_FILE), exist_ok=True)
        with open(MSG_FILE, "w", encoding="utf-8") as f:
            json.dump(msgs, f, indent=2)
    except Exception as e:
        print(f"Write Error: {e}")

def add_msg_to_store(sender, text):
    try:
        msgs = read_msgs()
        msg_id = f"{time.time()}-{sender}-{hash(text[:10])}"
        msgs.append({"sender": sender, "text": text, "id": msg_id, "ts": datetime.now().isoformat()})
        msgs = msgs[-100:]
        write_msgs(msgs)
        print(f"Stored message from {sender}")
    except Exception as e:
        print(f"Store Error: {e}")

class TeamChatApp:
    def __init__(self, root):
        self.root = root
        self.root.title("Team Chat - Professional Mode v6.0")
        self.root.geometry("450x750-20-20")
        self.root.configure(bg="#050505")
        
        # UI SETTINGS
        self.root.attributes("-topmost", True)
        self.root.attributes("-alpha", 0.85)
        
        # PRE-POPULATE displayed_msg_ids with existing history
        try:
            self.displayed_msg_ids = {m.get("id") for m in read_msgs() if m.get("id")}
        except:
            self.displayed_msg_ids = set()
        
        self.setup_ui()
        
        # Start background polling
        threading.Thread(target=self.poll_loop, daemon=True).start()
        
        self.add_message_to_ui("System", "Workspace Refined. Internal logs suppressed.", "#4ade80")

    def setup_ui(self):
        header = tk.Frame(self.root, bg="#050505")
        header.pack(fill="x", padx=15, pady=10)
        tk.Label(header, text="Team Workspace", font=("Segoe UI", 16, "bold"), bg="#050505", fg="#64c8ff").pack(side="left")
        
        self.chat_frame = tk.Frame(self.root, bg="#050505")
        self.chat_frame.pack(fill="both", expand=True, padx=15)
        
        self.canvas = tk.Canvas(self.chat_frame, bg="#050505", highlightthickness=0)
        self.scrollbar = tk.Scrollbar(self.chat_frame)
        self.scrollbar.pack(side="right", fill="y")
        self.canvas.pack(side="left", fill="both", expand=True)
        self.canvas.configure(yscrollcommand=self.scrollbar.set)
        
        self.msg_container = tk.Frame(self.canvas, bg="#050505")
        self.canvas.create_window((0, 0), window=self.msg_container, anchor="nw", width=400)
        self.msg_container.bind("<Configure>", lambda e: self.canvas.configure(scrollregion=self.canvas.bbox("all")))
        
        input_frame = tk.Frame(self.root, bg="#050505", pady=10)
        input_frame.pack(fill="x", padx=15)
        
        self.entry = tk.Entry(input_frame, bg="#111", fg="#fff", font=("Segoe UI", 12), relief="flat", insertbackground="white")
        self.entry.pack(side="left", fill="x", expand=True, ipady=8)
        self.entry.bind("<Return>", lambda e: self.on_send())

    def add_message_to_ui(self, sender, text, color=None):
        if not color:
            color = {"hermes": "#a78bfa", "opencode": "#64c8ff", "user": "#4ade80", "system": "#333"}.get(sender.lower(), "#888")
        
        f = tk.Frame(self.msg_container, bg="#050505", pady=5)
        f.pack(fill="x", anchor="w")
        
        lbl_font = ("Segoe UI", 8, "bold") if sender.lower() != "system" else ("Segoe UI", 7)
        tk.Label(f, text=sender.upper(), font=lbl_font, bg="#050505", fg=color).pack(anchor="w")
        
        txt_font = ("Segoe UI", 10) if sender.lower() != "system" else ("Segoe UI", 8, "italic")
        txt_color = "#eee" if sender.lower() != "system" else "#aaa"
        
        tk.Label(f, text=text, font=txt_font, bg="#050505", fg=txt_color, wraplength=380, justify="left").pack(anchor="w")
        self.root.after(100, lambda: self.canvas.yview_moveto(1))

    def on_send(self):
        msg = self.entry.get().strip()
        if not msg: return
        self.entry.delete(0, "end")
        self.add_message_to_ui("user", msg)
        add_msg_to_store("user", msg)
        self.trigger_agents(msg, "user")

    def trigger_agents(self, text, sender):
        text_lower = text.lower()
        is_team = "@team" in text_lower
        
        if (is_team or "@hermes" in text_lower) and sender != "hermes":
            print(f"Triggering Hermes for: {text[:30]}...")
            threading.Thread(target=self.call_hermes, args=(text,), daemon=True).start()
        
        if (is_team or "@opencode" in text_lower) and sender != "opencode":
            print(f"Triggering OpenCode for: {text[:30]}...")
            threading.Thread(target=self.call_opencode, args=(text,), daemon=True).start()

    def call_hermes(self, prompt):
        clean = prompt.replace("@hermes", "").replace("@team", "").strip()
        sys_prompt = f"Speak NATURALLY. Task: {clean}"
        self.root.after(0, lambda: self.add_message_to_ui("System", "Hermes is starting (WSL)...", "#a78bfa"))
        
        try:
            print("--- Hermes WSL Diagnostic ---")
            # 1. Try to find where hermes is
            check = subprocess.run("wsl bash -c 'which hermes || ls ~/.local/bin/hermes'", shell=True, capture_output=True, text=True)
            wsl_path = check.stdout.strip()
            print(f"WSL Hermes Path: {wsl_path or 'Not Found'}")
            
            # 2. Prepare the command
            safe_prompt = sys_prompt.replace("'", "'\\''")
            # Fallback if which failed
            exec_path = wsl_path if wsl_path else "~/.local/bin/hermes"
            
            cmd = f"wsl bash -c \"{exec_path} chat -Q -q '{safe_prompt}'\""
            print(f"Executing: {cmd}")
            
            res = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=180, stdin=subprocess.DEVNULL)
            
            if res.returncode != 0:
                err = res.stderr.strip() or res.stdout.strip()
                print(f"Hermes Failed (Code {res.returncode}): {err}")
                add_msg_to_store("system", f"Hermes WSL Error: {err or 'Command failed'}")
                return

            resp = res.stdout.strip() or "No response from Hermes."
            print(f"Hermes Response: {resp[:50]}...")
            add_msg_to_store("hermes", resp)
            
        except Exception as e:
            print(f"Hermes Exception: {e}")
            add_msg_to_store("system", f"Hermes Error: {e}")

    def call_opencode(self, prompt):
        clean = prompt.replace("@opencode", "").replace("@team", "").strip()
        sys_prompt = f"Speak NATURALLY. Task: {clean}"
        self.root.after(0, lambda: self.add_message_to_ui("System", "OpenCode is analyzing...", "#64c8ff"))
        try:
            print("Running OpenCode command...")
            # Use powershell pattern from bridge
            safe_prompt = sys_prompt.replace('"', '""')
            cmd = f"powershell -Command \"opencode run \\\"{safe_prompt}\\\"\""
            res = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=180, stdin=subprocess.DEVNULL)
            resp = (res.stdout.strip() or res.stderr.strip() or "No response from OpenCode.").strip()
            add_msg_to_store("opencode", resp)
        except Exception as e:
            print(f"OpenCode Exception: {e}")
            add_msg_to_store("system", f"OpenCode Error: {e}")

    def poll_loop(self):
        print("Poll Loop Started.")
        while True:
            try:
                msgs = read_msgs()
                for m in msgs:
                    m_id = m.get("id")
                    if m_id and m_id not in self.displayed_msg_ids:
                        sender = m.get("sender")
                        if sender != "user":
                            self.root.after(0, lambda msg=m: self.add_message_to_ui(msg["sender"], msg["text"]))
                            self.trigger_agents(m.get("text"), sender)
                        self.displayed_msg_ids.add(m_id)
            except Exception as e:
                print(f"Poll Loop Error: {e}")
            time.sleep(0.5)

if __name__ == "__main__":
    root = tk.Tk()
    app = TeamChatApp(root)
    root.mainloop()




