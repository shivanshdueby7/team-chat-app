import tkinter as tk
import json
import os
import sys
from pathlib import Path

try:
    import ctypes
    ctypes.windll.kernel32.SetPriorityClass(-1, 0x00004000)
except:
    pass

MEMORY_FILE = Path(os.path.expandvars('%USERPROFILE%')) / 'OneDrive' / 'Desktop' / 'hermes-living-mural' / 'memory-state.json'
LOG_FILE = Path(__file__).parent / 'mural.log'

def log(msg):
    try:
        with open(LOG_FILE, 'a') as f:
            f.write(f'{msg}\n')
    except:
        pass

log('Starting...')

app = tk.Tk()
app.title("Living Memory Mural")
app.attributes('-topmost', True)
app.attributes('-alpha', 0.95)

screen_w = app.winfo_screenwidth()
screen_h = app.winfo_screenheight()
app.geometry(f'380x500-{20}-{20}')
app.configure(bg='#0a0a0a')

log(f'Screen: {screen_w}x{screen_h}')

header = tk.Frame(app, bg='#0a0a0a')
header.pack(fill='x', padx=16, pady=(16,12))

tk.Label(header, text='🧠', font=('Segoe UI', 18), bg='#0a0a0a', fg='#64c8ff').pack(side='left')
tk.Label(header, text='Living Memory', font=('Segoe UI', 13, 'bold'), bg='#0a0a0a', fg='#e0e0e0').pack(side='left', padx=10)

tk.Label(header, text='●', font=('Segoe UI', 14), bg='#0a0a0a', fg='#4ade80').pack(side='right')

tk.Frame(app, bg='#1a1a2e').pack(fill='x', padx=16, pady=(0,12))

user_f = tk.Frame(app, bg='#0a0a0a')
user_f.pack(fill='x', padx=16, pady=(0,8))
tk.Label(user_f, text='👤 USER PROFILE', font=('Segoe UI', 9, 'bold'), bg='#0a0a0a', fg='#64c8ff').pack(anchor='w')
user_lbl = tk.Label(user_f, text='', font=('Segoe UI', 10), bg='#0a0a0a', fg='#b0b0b0', justify='left', wraplength=340)
user_lbl.pack(anchor='w', pady=(6,0))

agent_f = tk.Frame(app, bg='#0a0a0a')
agent_f.pack(fill='x', padx=16, pady=(8,12))
tk.Label(agent_f, text='🤖 AGENT MEMORY', font=('Segoe UI', 9, 'bold'), bg='#0a0a0a', fg='#a78bfa').pack(anchor='w')
agent_lbl = tk.Label(agent_f, text='', font=('Segoe UI', 10), bg='#0a0a0a', fg='#b0b0b0', justify='left', wraplength=340)
agent_lbl.pack(anchor='w', pady=(6,0))

meta_lbl = tk.Label(app, text='', font=('Segoe UI', 8), bg='#0a0a0a', fg='#606060')
meta_lbl.pack(pady=(0,16))

def update():
    try:
        if MEMORY_FILE.exists():
            with open(MEMORY_FILE) as f:
                data = json.load(f)
            
            user_parts = data.get('user_profile', '').split('§')
            agent_parts = data.get('agent_memory', '').split('§')
            
            user_text = '\n'.join([f'• {p.strip()}' for p in user_parts[:3] if p.strip()])
            agent_text = '\n'.join([f'• {p.strip()}' for p in agent_parts[:3] if p.strip()])
            
            user_lbl.config(text=user_text if user_text else '• No user profile')
            agent_lbl.config(text=agent_text if agent_text else '• No agent memory')
            meta_lbl.config(text=f'Updated: {data.get("last_updated", "unknown")}')
        else:
            user_lbl.config(text='• Memory file not found')
    except Exception as e:
        user_lbl.config(text=f'• Error loading')
        log(f'Error: {e}')
    
    app.after(3000, update)

update()
log('Running mainloop...')
app.mainloop()