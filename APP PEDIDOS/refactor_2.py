import re

file_path = r'c:\Users\user\Desktop\APP PEDIDOS\index.html'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Make inputs rounded-lg instead of rounded-xl
content = re.sub(r'<input([^>]*?)rounded-xl([^>]*?)>', r'<input\1rounded-lg\2>', content)
content = re.sub(r'<select([^>]*?)rounded-xl([^>]*?)>', r'<select\1rounded-lg\2>', content)

# Update the table header for label-md typography
content = content.replace('text-[9px]', 'text-[12px] tracking-wider')

# Ensure border colors of inputs match the neutral gray
content = content.replace('border-blue-200 dark:border-blue-900/50', 'border-zinc-200 dark:border-zinc-800')
content = content.replace('bg-blue-50 dark:bg-slate-900/50', 'bg-zinc-50 dark:bg-zinc-900')

# Secondary buttons
content = content.replace('bg-zinc-100 dark:bg-zinc-800 text-gray-700', 'bg-transparent border border-zinc-200 dark:border-zinc-800 text-zinc-900')

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Done pass 2")
