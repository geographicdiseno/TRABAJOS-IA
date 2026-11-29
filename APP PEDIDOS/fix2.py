import re

files = [
    r"c:\Users\user\Desktop\APP PEDIDOS\index.html",
    r"c:\Users\user\Desktop\APP PEDIDOS\www\index.html"
]

for file_path in files:
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()

        # 1. Revertir extractDataMulti
        regex_bad = r"const raw = m\[1\] \|\| m\[0\];\s*const digits = raw\.replace\(/\\D/g, ''\);\s*if \(digits && digits\.length >= 5\) patentes\.push\(digits\);"
        regex_good = r"const digits = (m[1] || m[0]).match(/\\d+/);\n                if (digits && digits[0].length >= 5) patentes.push(digits[0]);"
        
        content = re.sub(regex_bad, regex_good, content)

        # 2. Agregar el boton de copiado al HTML
        old_input = """<div class="col-span-1">
                    <label
                        class="text-[13px] font-medium font-bold text-zinc-500 dark:text-zinc-400 uppercase ml-1">Patente</label>
                    <input type="number" id="f-patente" placeholder="123456"
                        class="w-full p-2 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm outline-none font-bold focus:border-zinc-900 dark:focus:border-zinc-400 dark:text-zinc-200 transition-colors rounded-lg transition-opacity">
                </div>"""
                
        new_input = """<div class="col-span-1">
                    <label class="text-[13px] font-medium font-bold text-zinc-500 dark:text-zinc-400 uppercase ml-1">Patente</label>
                    <div class="relative flex items-center">
                        <input type="number" id="f-patente" placeholder="123456"
                            class="w-full p-2 pr-10 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm outline-none font-bold focus:border-zinc-900 dark:focus:border-zinc-400 dark:text-zinc-200 transition-colors rounded-lg transition-opacity">
                        <button type="button" onclick="copiarPatente()" class="absolute right-2 p-1.5 text-blue-500 hover:text-blue-700 dark:hover:text-blue-400 active:scale-95 transition-transform bg-blue-50 dark:bg-zinc-800 rounded-md" title="Copiar patente">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                        </button>
                    </div>
                </div>"""

        if old_input in content:
            content = content.replace(old_input, new_input)
            
        # 3. Restaurar procesarImagen sin auto-copiado
        old_procesar = """                } else if (results.length === 1) {
                    // Normal
                    document.getElementById('f-patente').value = results[0].num;
                    if (results[0].num) {
                        navigator.clipboard.writeText(results[0].num).catch(()=>{});
                        toast("Datos extraídos y patente copiada.", "success");
                    } else {
                        toast("Datos extraídos correctamente.", "success");
                    }
                    document.getElementById('f-tipo').value = "Normal";
                    document.getElementById('f-sku').value = results[0].sku;
                    pedidoPendiente = null;
                } else {
                    // Bipicking (>= 2 pedidos detectados)
                    document.getElementById('f-patente').value = results[0].num;
                    if (results[0].num) {
                        navigator.clipboard.writeText(results[0].num).catch(()=>{});
                        toast("Bipicking A cargado y patente copiada.", "success");
                    } else {
                        toast("Bipicking A cargado.", "success");
                    }
                    document.getElementById('f-tipo').value = "Bipicker";
                    document.getElementById('f-sku').value = results[0].sku;
                    
                    pedidoPendiente = { patente: results[1].num, tipo: "Bipicker", sku: results[1].sku };
                }"""
                
        new_procesar = """                } else if (results.length === 1) {
                    // Normal
                    document.getElementById('f-patente').value = results[0].num;
                    document.getElementById('f-tipo').value = "Normal";
                    document.getElementById('f-sku').value = results[0].sku;
                    pedidoPendiente = null;
                    toast("Datos extraídos correctamente en el formulario.", "success");
                } else {
                    // Bipicking (>= 2 pedidos detectados)
                    document.getElementById('f-patente').value = results[0].num;
                    document.getElementById('f-tipo').value = "Bipicker";
                    document.getElementById('f-sku').value = results[0].sku;
                    
                    pedidoPendiente = { patente: results[1].num, tipo: "Bipicker", sku: results[1].sku };
                    
                    toast("Bipicking: Pedido A cargado. Guárdalo para cargar el B.", "success");
                }"""

        if old_procesar in content:
            content = content.replace(old_procesar, new_procesar)

        # 4. Agregar funcion copiarPatente despues de toast
        if "function copiarPatente()" not in content:
            content = content.replace(
                "// Exportar a CSV usando el nuevo formato de Ciclo de Pago",
                "function copiarPatente() {\n            const val = document.getElementById('f-patente').value;\n            if (val) {\n                navigator.clipboard.writeText(val).catch(()=>{});\n                toast('Patente copiada al portapapeles', 'success');\n            } else {\n                toast('No hay patente para copiar', 'error');\n            }\n        }\n\n        // Exportar a CSV usando el nuevo formato de Ciclo de Pago"
            )

        with open(file_path, "w", encoding="utf-8") as f:
            f.write(content)
        print(f"Updated {file_path}")
    except Exception as e:
        print(f"Error processing {file_path}: {e}")

print("Done")
