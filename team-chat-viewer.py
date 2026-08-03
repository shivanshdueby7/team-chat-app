import tkinter as tk
import subprocess
import threading
import json
import os
import sys
from datetime import datetime
from pathlib import Path
import traceback

LOG_FILE = str(Path(__file__).parent) + "/team-chat.log"

def log(msg):
    ts = datetime.now().strftime("%H:%M:%S")
    try:
        with open(LOG_FILE, "a", encoding="utf-8") as f:
            f.write(f"[{ts}] {msg}\n")
    except:
        pass
    print(f"[{ts}] {msg}")

try:
    log("Starting Team Chat...")
    
    root = tk.Tk()
    root.title("Team Chat")
    root.attributes("-topmost", True)
    root.attributes("-alpha", 0.92)
    
    sw = root.winfo_screenwidth()
    sh = root.winfo_screenheight()
    root.geometry(f"420x600-{20}-{20}")
    root.configure(bg="#0a0a0a")
    
    log(f"Screen: {sw}x{sh}")
    
    header = tk.Frame(root, bg="#0a0a0a")
    header.pack(fill="x", padx=12, pady=12)
    
    tk.Label(header, text="Team Chat", font=("Segoe UI", 14, "bold"), bg="#0a0a0a", fg="#64c8ff").pack(side="left")
    tk.Label(header, text="*", font=("Segoe UI", 12), bg="#0a0a0a", fg="#4ade80").pack(side="right")
    
    sep = tk.Frame(root, bg="#1a1a2e", height=2)
    sep.pack(fill="x", padx=12)
    
    chat_frame = tk.Frame(root, bg="#0a0a0a")
    chat_frame.pack(fill="both", expand=True, padx=12)
    
    canvas = tk.Canvas(chat_frame, bg="#0a0a0a", highlightthickness=0)
    scrollbar = tk.Scrollbar(chat_frame)
    scrollbar.pack(side="right", fill="y")
    canvas.pack(side="left", fill="both", expand=True)
    canvas.configure(yscrollcommand=scrollbar.set)
    scrollbar.configure(command=canvas.yview)
    
    msg_container = tk.Frame(canvas, bg="#0a0a0a")
    canvas.create_window((0, 0), window=msg_container, anchor="nw")
    
    def on_configure(event):
        canvas.configure(scrollregion=canvas.bbox("all"))
    msg_container.bind("<Configure>", on_configure)
    
    chat_labels = []
    
    def add_message(text, sender="system"):
        color = {"hermes": "#a78bfa", "opencode": "#64c8ff", "user": "#4ade80", "system": "#666"}.get(sender.lower(), "#888")
        
        frame = tk.Frame(msg_container, bg="#0a0a0a", pady=2)
        frame.pack(fill="x", anchor="w")
        
        tk.Label(frame, text=sender.upper(), font=("Segoe UI", 7, "bold"), bg="#0a0a0a", fg=color).pack(anchor="w")
        tk.Label(frame, text=text[:500], font=("Segoe UI", 9), bg="#0a0a0a", fg="#ccc", wraplength=360, justify="left", anchor="w").pack(anchor="w")
        
        chat_labels.append(frame)
        
        root.after(50, lambda: canvas.yview_moveto(1.0))
    
    sep2 = tk.Frame(root, bg="#1a1a2e", height=2)
    sep2.pack(fill="x", padx=12, pady=10)
    
    input_frame = tk.Frame(root, bg="#0a0a0a")
    input_frame.pack(fill="x", padx=12, pady=12)
    
    entry = tk.Entry(input_frame, bg="#1a1a2e", fg="#fff", font=("Segoe UI", 10), relief="flat")
    entry.pack(side="left", fill="x", expand=True, ipady=8)
    
    def send_msg():
        msg = entry.get().strip()
        if not msg:
            return
        entry.delete(0, "end")
        add_message(msg, "user")
        
        if "@hermes" in msg.lower() or msg.lower().startswith("hermes "):
            prompt = msg.replace("@hermes", "").replace("hermes", "").strip()
            if prompt:
                add_message(f"Asking Hermes: {prompt[:40]}...", "system")
                def run_hermes():
                    try:
                        escaped = prompt.replace("'", "'\\''")
                        cmd = f'wsl bash -c "~/.local/bin/hermes -z '" + escaped + "'"'
                        result = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=90)
                        response = result.stdout.strip() or result.stderr.strip() or "No response"
                        root.after(0, lambda: add_message(response[:800], "hermes"))
                    except Exception as e:
                        root.after(0, lambda: add_message(f"Error: {str(e)}", "system"))
                threading.Thread(target=run_hermes, daemon=True).start()
        else:
            add_message("Use @hermes <message> to talk to Hermes", "system")
    
    entry.bind("<Return>", lambda e: send_msg())
    
    add_message("Welcome to Team Chat!", "system")
    add_message("Type @hermes <your message>", "system")
    add_message("to chat with Hermes via OpenCode", "system")
    
    log("Running mainloop...")
    root.mainloop()

except Exception as e:
    with open(LOG_FILE, "w") as f:
        f.write(f"ERROR: {e}\n")
        f.write(traceback.format_exc())
    print(f"FATAL: {e}")