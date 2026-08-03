import tkinter as tk
import json
import os

MEM = os.path.expandvars('%USERPROFILE%') + '/OneDrive/Desktop/hermes-living-mural/memory-state.json'

root = tk.Tk()
root.title("🧠 Living Memory")
root.attributes('-topmost', True)
root.attributes('-alpha', 0.9)
root.geometry('350x400-10-10')
root['bg'] = '#0a0a0a'

tk.Label(root, text='🧠 Living Memory', font=('Segoe UI', 14, 'bold'), bg='#0a0a0a', fg='#64c8ff').pack(pady=10)

user_txt = tk.Label(root, text='', bg='#0a0a0a', fg='#ccc', font=('Segoe UI', 9), wrap340=330, justify='left')
user_txt.pack(padx=10, pady=5)
agent_txt = tk.Label(root, text='', bg='#0a0a0a', fg='#ccc', font=('Segoe UI', 9), wrap340=330, justify='left')
agent_txt.pack(padx=10, pady=5)
meta = tk.Label(root, text='', bg='#0a0a0a', fg='#666', font=('Segoe UI', 8))
meta.pack(pady=5)

def upd():
    try:
        if os.path.exists(MEM):
            d = json.load(open(MEM))
            u = d.get('user_profile', '').split('§')
            a = d.get('agent_memory', '').split('§')
            user_txt['text'] = '\n'.join(['• ' + p.strip() for p in u[:3] if p.strip()])
            agent_txt['text'] = '\n'.join(['• ' + p.strip() for p in a[:3] if p.strip()])
            meta['text'] = 'Updated: ' + d.get('last_updated', '')[:19]
        else:
            user_txt['text'] = 'Loading...'
    except Exception as e:
        user_txt['text'] = str(e)[:50]
    root.after(3000, upd)

upd()
root.mainloop()