import tkinter as tk
import os
import json
import subprocess
import threading
import time
from datetime import datetime

MSG_FILE = "C:/Users/shiva/OneDrive/Desktop/hermes-living-mural/team-messages.json"
LOG_FILE = "C:/Users/shiva/OneDrive/Desktop/hermes-living-mural/team.log"

def log(msg):
    ts = datetime.now().strftime("%H:%M:%S")
    with open(LOG_FILE, "a") as f:
        f.write(f"[{ts}] {msg}\n")

def read_msgs():
    try:
        if os.path.exists(MSG_FILE):
            with open(MSG_FILE) as f:
                return json.load(f)
    except:
        pass
    return []

def write_msgs(msgs):
    try:
        with open(MSG_FILE, "w") as f:
            json.dump(msgs, f)
    except:
        pass

def add_msg(sender, text):
    msgs = read_msgs()
    msgs.append({"sender": sender, "text": text, "time": time.time()})
    msgs = msgs[-100:]
    write_msgs(msgs)

log("Starting Team Chat GUI...")

root = tk.Tk()
root.title("Team Chat - OpenCode + Hermes")
root.attributes("-topmost", True)
root.attributes("-alpha", 0.92)
root.configure(bg="#0a0a0a")

sw = root.winfo_screenwidth()
root.geometry(f"420x620-{20}-{20}")
root.configure(bg="#0a0a0a")

header = tk.Frame(root, bg="#0a0a0a")
header.pack(fill="x", padx=14, pady=12)
tk.Label(header, text="Team Chat", font=("Segoe UI", 14, "bold"), bg="#0a0a0a", fg="#64c8ff").pack(side="left")
tk.Label(header, text="●", font=("Segoe UI", 12), bg="#0a0a0a", fg="#4ade80").pack(side="right")

sep = tk.Frame(root, bg="#1a1a2e", height=2)
sep.pack(fill="x", padx=14)

chat_frame = tk.Frame(root, bg="#0a0a0a")
chat_frame.pack(fill="both", expand=True, padx=14)

canvas = tk.Canvas(chat_frame, bg="#0a0a0a", highlightthickness=0)
scrollbar = tk.Scrollbar(chat_frame, bg="#0a0a0a", troughcolor="#0a0a0a")
scrollbar.pack(side="right", fill="y")
canvas.pack(side="left", fill="both", expand=True)
canvas.configure(yscrollcommand=scrollbar.set)
scrollbar.configure(command=canvas.yview)

msg_container = tk.Frame(canvas, bg="#0a0a0a")
canvas.create_window((0, 0), window=msg_container, anchor="nw")

def on_configure(event):
    canvas.configure(scrollregion=canvas.bbox("all"))
msg_container.bind("<Configure>", on_configure)

def add_message(text, sender, color):
    f = tk.Frame(msg_container, bg="#0a0a0a", pady=3)
    f.pack(fill="x", anchor="w")
    
    c = {"hermes": "#a78bfa", "opencode": "#64c8ff", "user": "#4ade80", "system": "#555"}.get(sender.lower(), "#888")
    tk.Label(f, text=sender.upper(), font=("Segoe UI", 7, "bold"), bg="#0a0a0a", fg=c).pack(anchor="w")
    tk.Label(f, text=text[:500], font=("Segoe UI", 9), bg="#0a0a0a", fg="#ccc", wraplength=360, justify="left").pack(anchor="w")

sep2 = tk.Frame(root, bg="#1a1a2e", height=2)
sep2.pack(fill="x", padx=14, pady=10)

input_frame = tk.Frame(root, bg="#0a0a0a")
input_frame.pack(fill="x", padx=14, pady=12)

entry = tk.Entry(input_frame, bg="#1a1a2e", fg="#fff", font=("Segoe UI", 11), relief="flat")
entry.pack(side="left", fill="x", expand=True, ipady=10)

def send_msg():
    msg = entry.get().strip()
    if not msg:
        return
    entry.delete(0, "end")
    add_message(msg, "user", "#4ade80")
    add_msg("user", msg)
    
    msg_lower = msg.lower()
    
    if msg_lower.startswith("@hermes "):
        prompt = msg[8:].strip()
        if prompt:
            add_message(f"Asking: {prompt[:30]}...", "system", "#555")
            threading.Thread(target=lambda: call_hermes(prompt), daemon=True).start()
    
    elif msg_lower.startswith("@opencode "):
        prompt = msg[10:].strip()
        if prompt:
            add_message(f"Asking OpenCode: {prompt[:30]}...", "system", "#555")
            add_message(f"OpenCode hears: {prompt[:50]}...", "opencode", "#64c8ff")
            add_msg("opencode", f"OpenCode hears: {prompt}")
    
    elif msg_lower.startswith("hermes ") or msg_lower.startswith("ask hermes "):
        prompt = msg.replace("hermes", "").replace("ask hermes", "").strip()
        if prompt:
            threading.Thread(target=lambda: call_hermes(prompt), daemon=True).start()
    
    else:
        add_message("Use @hermes or @opencode to talk to an agent", "system", "#555")

def call_hermes(prompt):
    try:
        escaped = prompt.replace("'", "'\\''")
        # pyrefly: ignore [parse-error]
        cmd = f'wsl bash -c "~/.local/bin/hermes -z \\'{escaped}\
        # pyrefly: ignore [parse-error]
        result = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=90)
        response = result.stdout.strip() or result.stderr.strip() or "No response"
        add_message(response[:500], "hermes", "#a78bfa")
        add_msg("hermes", response[:500])
        log(f"Hermes: {response[:50]}...")
    except Exception as e:
        add_message(f"Error: {str(e)[:100]}", "system", "#ff6b6b")
        log(f"Error: {e}")

entry.bind("<Return>", lambda e: send_msg())

add_message("Welcome to Team Chat!", "system", "#4ade80")
add_message("Use @hermes <message> to chat with Hermes", "system", "#888")
add_message("Use @opencode <message> to chat with OpenCode", "system", "#888")
log("Starting mainloop...")

def check_updates():
    msgs = read_msgs()
    for m in msgs:
        sender = m.get("sender", "unknown")
        text = m.get("text", "")
        if text and sender not in ["user"]:
            add_message(text[:200], sender, "#888")
    root.after(3000, check_updates)

check_updates()
root.mainloop()