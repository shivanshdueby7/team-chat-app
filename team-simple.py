import tkinter as tk
import os
import json
import subprocess
import threading
import time
from datetime import datetime

MSG_FILE = "C:/Users/shiva/OneDrive/Desktop/hermes-living-mural/team-messages.json"

print("Starting Team Chat...")

root = tk.Tk()
root.title("Team Chat")
root.attributes("-topmost", True)
root.attributes("-alpha", 0.92)
root.geometry("420x600-20-20")
root.configure(bg="#0a0a0a")

header = tk.Frame(root, bg="#0a0a0a")
header.pack(fill="x", padx=14, pady=12)
tk.Label(header, text="Team Chat", font=("Segoe UI", 14, "bold"), bg="#0a0a0a", fg="#64c8ff").pack(side="left")
tk.Label(header, text="LIVE", font=("Segoe UI", 10), bg="#0a0a0a", fg="#4ade80").pack(side="right")

chat_frame = tk.Frame(root, bg="#0a0a0a")
chat_frame.pack(fill="both", expand=True, padx=14)

canvas = tk.Canvas(chat_frame, bg="#0a0a0a", highlightthickness=0)
scrollbar = tk.Scrollbar(chat_frame)
scrollbar.pack(side="right", fill="y")
canvas.pack(side="left", fill="both", expand=True)
canvas.configure(yscrollcommand=scrollbar.set)
scrollbar.configure(command=canvas.yview)

msg_container = tk.Frame(canvas, bg="#0a0a0a")
canvas.create_window((0, 0), window=msg_container, anchor="nw")
msg_container.bind("<Configure>", lambda e: canvas.configure(scrollregion=canvas.bbox("all")))

msg_widgets = []

def add_msg(text, sender, color):
    f = tk.Frame(msg_container, bg="#0a0a0a", pady=2)
    f.pack(fill="x", anchor="w")
    tk.Label(f, text=sender.upper(), font=("Segoe UI", 7, "bold"), bg="#0a0a0a", fg=color).pack(anchor="w")
    tk.Label(f, text=text[:500], font=("Segoe UI", 9), bg="#0a0a0a", fg="#ccc", wraplength=360, justify="left").pack(anchor="w")
    msg_widgets.append(f)
    root.after(50, lambda: canvas.yview_moveto(1))

input_frame = tk.Frame(root, bg="#0a0a0a")
input_frame.pack(fill="x", padx=14, pady=12)

entry = tk.Entry(input_frame, bg="#1a1a2e", fg="#fff", font=("Segoe UI", 11), relief="flat")
entry.pack(side="left", fill="x", expand=True, ipady=10)

def send_msg():
    msg = entry.get().strip()
    if not msg:
        return
    entry.delete(0, "end")
    add_msg(msg, "user", "#4ade80")
    
    msg_lower = msg.lower()
    
    if msg_lower.startswith("@hermes "):
        prompt = msg[8:].strip()
        add_msg(f"Asking Hermes: {prompt[:40]}...", "system", "#555")
        threading.Thread(target=lambda p=prompt: call_hermes(p), daemon=True).start()
    
    elif msg_lower.startswith("@opencode "):
        prompt = msg[10:].strip()
        add_msg(f"OpenCode hears: {prompt[:40]}...", "opencode", "#64c8ff")
    
    else:
        add_msg("Use @hermes or @opencode to talk", "system", "#555")

def call_hermes(prompt):
    try:
        escaped = prompt.replace("'", "'\\''")
        cmd = f'wsl bash -c "~/.local/bin/hermes -z \\'{escaped}\\'"'
        result = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=90)
        response = result.stdout.strip() or result.stderr.strip() or "No response"
        root.after(0, lambda: add_msg(response[:600], "hermes", "#a78bfa"))
    except Exception as e:
        root.after(0, lambda: add_msg(f"Error: {str(e)[:50]}", "system", "#ff6b6b"))

entry.bind("<Return>", lambda e: send_msg())

add_msg("Welcome! Use @hermes to chat with Hermes", "system", "#4ade80")

print("Running...")
root.mainloop()