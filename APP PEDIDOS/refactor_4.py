import re

file_path = r'c:\Users\user\Desktop\APP PEDIDOS\index.html'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Fix 'Configuración de Nube' title
content = content.replace('<h2 class="text-white font-bold text-xs uppercase tracking-wider">Configuración de Nube</h2>', 
                          '<h2 class="text-zinc-900 dark:text-zinc-50 font-bold text-xs uppercase tracking-wider">Configuración de Nube</h2>')

# Fix Dashboard Compacto main div
content = content.replace('<div class="bg-zinc-100 dark:bg-zinc-900 p-4 rounded-xl  text-white col-span-2 flex justify-between border dark:border-zinc-800">',
                          '<div class="bg-zinc-100 dark:bg-zinc-900 p-4 rounded-xl text-zinc-900 dark:text-zinc-50 col-span-2 flex justify-between border border-zinc-200 dark:border-zinc-800">')

# Fix text-white inside Dashboard Compacto
# These spans and h2 are inside the dashboard, causing white text on light gray.
content = content.replace('<h2 id="t-neto" class="text-3xl font-black leading-tight text-white mt-1">', '<h2 id="t-neto" class="text-3xl font-black leading-tight text-zinc-900 dark:text-white mt-1">')
content = content.replace('span id="t-tramo1" class="text-white"', 'span id="t-tramo1" class="text-zinc-900 dark:text-white"')
content = content.replace('span id="t-tramo2" class="text-white"', 'span id="t-tramo2" class="text-zinc-900 dark:text-white"')
content = content.replace('span id="t-hoy" class="text-white', 'span id="t-hoy" class="text-zinc-900 dark:text-white')
content = content.replace('span id="t-count-hoy" class="text-white', 'span id="t-count-hoy" class="text-zinc-900 dark:text-white')
content = content.replace('span id="t-bruto" class="text-white', 'span id="t-bruto" class="text-zinc-900 dark:text-white')
content = content.replace('span id="t-count" class="text-white', 'span id="t-count" class="text-zinc-900 dark:text-white')

# Fix lingering text-slate-400 and text-slate-700
content = content.replace('text-slate-400', 'text-zinc-500 dark:text-zinc-400')
content = content.replace('text-slate-700', 'text-zinc-700')

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Done pass 4")
