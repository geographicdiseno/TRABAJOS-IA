import re

file_path = r'c:\Users\user\Desktop\APP PEDIDOS\index.html'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Typography
content = re.sub(r'https://fonts.googleapis.com/css2\?family=Montserrat.*&display=swap', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap', content)
content = re.sub(r"font-family: 'Montserrat', system-ui, sans-serif;", "font-family: 'Inter', system-ui, sans-serif;", content)
content = re.sub(r'\.font-round \{ font-family: \'Quicksand\', sans-serif; \}', '', content)
content = content.replace('font-round ', '')

# 2. Shadows (remove all)
content = re.sub(r'\bshadow-(sm|md|lg|xl|2xl)\b', '', content)
content = re.sub(r'\bshadow\b', '', content) 

# 3. Shapes
content = content.replace('rounded-2xl', 'rounded-xl')

# 4. Colors
# Backgrounds & Cards
content = content.replace('bg-slate-50 dark:bg-slate-900', 'bg-zinc-50 dark:bg-zinc-950')
content = content.replace('bg-white dark:bg-slate-800', 'bg-white dark:bg-zinc-900')
content = content.replace('bg-slate-900 dark:bg-slate-950', 'bg-zinc-100 dark:bg-zinc-900')

# Borders
content = content.replace('border-gray-100 dark:border-slate-700', 'border-zinc-200 dark:border-zinc-800')
content = content.replace('border-gray-200 dark:border-slate-700', 'border-zinc-200 dark:border-zinc-800')
content = content.replace('dark:border-slate-800', 'dark:border-zinc-800')
content = content.replace('dark:border-slate-700', 'dark:border-zinc-800')

# Texts
content = content.replace('text-slate-900 dark:text-slate-100', 'text-zinc-900 dark:text-zinc-50')
content = content.replace('text-slate-900 dark:text-white', 'text-zinc-900 dark:text-zinc-50')
content = content.replace('text-gray-900 dark:text-white', 'text-zinc-900 dark:text-zinc-50')
content = content.replace('text-gray-400 dark:text-slate-400', 'text-zinc-500 dark:text-zinc-400')
content = content.replace('text-gray-500 dark:text-slate-400', 'text-zinc-500 dark:text-zinc-400')
content = content.replace('text-slate-400 dark:text-slate-500', 'text-zinc-500 dark:text-zinc-400')
content = content.replace('text-slate-300', 'text-zinc-300')
content = content.replace('text-gray-600', 'text-zinc-600')

# Buttons and Accents
content = content.replace('bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900', 'bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900')
content = content.replace('bg-slate-200 dark:bg-slate-700', 'bg-zinc-200 dark:bg-zinc-800')
content = content.replace('bg-gray-100 dark:bg-slate-700', 'bg-zinc-100 dark:bg-zinc-800')

# Inputs and specifics
content = content.replace('bg-gray-50 dark:bg-slate-900', 'bg-zinc-50 dark:bg-zinc-900')
content = content.replace('focus:border-slate-800 dark:focus:border-slate-400', 'focus:border-zinc-900 dark:focus:border-zinc-400')
content = content.replace('dark:text-slate-200', 'dark:text-zinc-200')
content = content.replace('text-slate-700 dark:text-slate-300', 'text-zinc-700 dark:text-zinc-300')
content = content.replace('dark:bg-slate-950', 'dark:bg-zinc-950')
content = content.replace('bg-gray-50 dark:bg-slate-800/50', 'bg-zinc-100 dark:bg-zinc-900')
content = content.replace('bg-gray-50 dark:bg-slate-900/80', 'bg-zinc-100 dark:bg-zinc-900')
content = content.replace('divide-gray-50 dark:divide-slate-700/50', 'divide-zinc-200 dark:divide-zinc-800')

# Table specific
content = content.replace('hover:bg-gray-50 dark:hover:bg-slate-700/50', 'hover:bg-zinc-100 dark:hover:bg-zinc-800')
content = content.replace('bg-slate-200 dark:bg-slate-700', 'bg-zinc-200 dark:bg-zinc-800')

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print('Done!')
