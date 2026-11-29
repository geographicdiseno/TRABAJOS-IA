import re

files = [
    r"c:\Users\user\Desktop\APP PEDIDOS\index.html",
    r"c:\Users\user\Desktop\APP PEDIDOS\www\index.html"
]

for file_path in files:
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()

        # 1. Quitar oninput de f-patente
        content = re.sub(
            r'<input type="number" id="f-patente" placeholder="123456" oninput="[^"]*"',
            r'<input type="number" id="f-patente" placeholder="123456"',
            content
        )

        # 2. Arreglar extractDataMulti para que no omita dígitos por espacios o guiones
        content = re.sub(
            r'const digits = \(m\[1\] \|\| m\[0\]\)\.match\(/\\d\+/\);\s*if \(digits && digits\[0\]\.length >= 5\) patentes\.push\(digits\[0\]\);',
            r"const raw = m[1] || m[0];\n                const digits = raw.replace(/\\D/g, '');\n                if (digits && digits.length >= 5) patentes.push(digits);",
            content
        )

        # 3. Arreglar procesarImagen para que copie al portapapeles y notifique
        old_procesar = """                } else if (results.length === 1) {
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
                    
        new_procesar = """                } else if (results.length === 1) {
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

        if old_procesar in content:
            content = content.replace(old_procesar, new_procesar)
        
        old_procesar_mod = """                } else if (results.length === 1) {
                    // Normal
                    document.getElementById('f-patente').value = results[0].num;
                    if (results[0].num) {
                        navigator.clipboard.writeText(results[0].num).catch(()=>{});
                        toast("Datos extraídos y patente copiada.", "success");
                    } else {
                        toast("Datos extraídos correctamente en el formulario.", "success");
                    }
                    document.getElementById('f-tipo').value = "Normal";
                    document.getElementById('f-sku').value = results[0].sku;
                    pedidoPendiente = null;
                } else {
                    // Bipicking (>= 2 pedidos detectados)
                    document.getElementById('f-patente').value = results[0].num;
                    if (results[0].num) {
                        navigator.clipboard.writeText(results[0].num).catch(()=>{});
                        toast("Bipicking: Pedido A cargado y patente copiada.", "success");
                    } else {
                        toast("Bipicking: Pedido A cargado. Guárdalo para cargar el B.", "success");
                    }
                    document.getElementById('f-tipo').value = "Bipicker";
                    document.getElementById('f-sku').value = results[0].sku;
                    
                    pedidoPendiente = { patente: results[1].num, tipo: "Bipicker", sku: results[1].sku };
                }"""
                    
        if old_procesar_mod in content:
            content = content.replace(old_procesar_mod, new_procesar)

        with open(file_path, "w", encoding="utf-8") as f:
            f.write(content)
        print(f"Updated {file_path}")
    except Exception as e:
        print(f"Error processing {file_path}: {e}")

print("Done")
