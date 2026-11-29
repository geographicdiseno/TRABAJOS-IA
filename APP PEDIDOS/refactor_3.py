import re

file_path = r'c:\Users\user\Desktop\APP PEDIDOS\index.html'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Fix remaining slate instances
content = content.replace('bg-slate-900', 'bg-zinc-900')
content = content.replace('text-slate-700', 'text-zinc-700')
content = content.replace('text-slate-500', 'text-zinc-500')
content = content.replace('text-slate-400', 'text-zinc-400')
content = content.replace('border-slate-700', 'border-zinc-800')
content = content.replace('bg-slate-800', 'bg-zinc-800')
content = content.replace('dark:bg-slate-800/80', 'dark:bg-zinc-800/80')

# Apply data-tabular styles to table cells with numbers
content = content.replace('text-[9px]', 'text-[13px] font-medium')
content = content.replace('text-[10px]', 'text-[13px] font-medium')
# Revert the table header if it got affected, but it's already text-[12px]

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Done pass 3")
