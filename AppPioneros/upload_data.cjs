const fetch = require('node-fetch').default || require('node-fetch');

async function uploadData() {
  console.log("Comenzando procesamiento...");
  const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzcjMbTtrLHPxYSVDm5TWmQdmoM4SWqOk1v2UeUaCjIs4Lz4oKcc7Y_G4IO5KZ60vB9/exec";
  const csvUrl = "https://docs.google.com/spreadsheets/d/1QplfJNTko9z3B4Qofv7juKK3i8TiDKvA0Z8gBcC3oKQ/export?format=csv&gid=516467413";
  
  try {
    const csvRes = await fetch(csvUrl);
    const data = await csvRes.text();
    
    const lines = data.split('\n');
    const pioneros = [];
    
    for (let i = 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      
      let row = [];
      let inQuotes = false;
      let currentValue = '';
      
      for (let char of lines[i]) {
        if (char === '"') inQuotes = !inQuotes;
        else if (char === ',' && !inQuotes) { row.push(currentValue); currentValue = ''; }
        else currentValue += char;
      }
      row.push(currentValue);
      row = row.map(v => v.trim());
      if (!row[0]) continue;
      
      const rawRut = (row[1] || '').trim();


      const pionero = {
        id: rawRut ? rawRut.replace(/[^0-9kK]/g, '').toLowerCase() : `p-${Date.now()}-${i}`,
        name: row[0] || '',
        rut: rawRut,
        birthDate: row[2] || '',
        age: parseInt(row[3]) || '',
        comunidad: row[6] || '',
        etapa: (row[7] || '').toUpperCase().includes('CRUZ') ? 'CRUZ DEL SUR' : ((row[7] || '').toUpperCase().includes('CUMBRE') ? 'CUMBRE' : 'SENDERO'),
        competencias: '',
        promesa: row[8] || 'No promesado',
        phone: row[9] || '',
        email: row[10] || '',
        address: row[14] || '',
        comentario: `Apoderado: ${row[11]} (${row[12]}). Alergias: ${row[15]||'Ninguna'}`
      };
      pioneros.push(pionero);
    }
    
    console.log(`Enviando ${pioneros.length} pioneros a Google Sheets...`);
    const payload = JSON.stringify({ pioneros, ciclo: { title: "Ciclo: Actividades 2026", activities: [] }, lastUpdate: Date.now() });
    
    // Native fetch from Node 21+ or polyfill
    const _fetch = globalThis.fetch;
    const res = await _fetch(SCRIPT_URL, {
      method: 'POST',
      body: payload,
      headers: { 'Content-Type': 'text/plain' },
      redirect: 'follow'
    });
    
    console.log("Respuesta de Google:", await res.text());
  } catch (err) { console.error(err); }
}
uploadData();
