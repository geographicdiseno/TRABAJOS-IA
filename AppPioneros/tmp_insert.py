import sys

lines = open('src/App.jsx', encoding='utf-8').readlines()

mini_map_lines = [
    '\n',
    '             {formData.coords && (\n',
    '               <div className="rounded-xl overflow-hidden border border-[#4B0082]/20 shadow-sm">\n',
    '                 <div className="flex items-center gap-1 px-3 py-1.5 bg-[#4B0082]/5 border-b border-[#4B0082]/10">\n',
    '                   <MapPin className="w-3 h-3 text-[#4B0082]" />\n',
    '                   <span className="text-[9px] font-black text-[#4B0082] uppercase tracking-wider">Vista previa del pin</span>\n',
    '                 </div>\n',
    '                 <iframe\n',
    '                   title="preview-mapa"\n',
    '                   src={`https://www.openstreetmap.org/export/embed.html?bbox=${formData.coords[1]-0.008},${formData.coords[0]-0.006},${formData.coords[1]+0.008},${formData.coords[0]+0.006}&layer=mapnik&marker=${formData.coords[0]},${formData.coords[1]}`}\n',
    '                   className="w-full"\n',
    '                   style={{ height: 160, border: 0 }}\n',
    '                   loading="lazy"\n',
    '                 />\n',
    '               </div>\n',
    '             )}\n',
    '\n',
]

# Insert after line 283 (index 282) — the blank line after </div> closing address block
new_lines = lines[:283] + mini_map_lines + lines[283:]
open('src/App.jsx', 'w', encoding='utf-8').writelines(new_lines)
print(f'Done. Total lines: {len(new_lines)}')
