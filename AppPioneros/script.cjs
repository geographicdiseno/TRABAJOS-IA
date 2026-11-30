const fetch = require('node-fetch'); // Not needed for Node 18+
async function run() {
    const fs = require('fs');
    try {
        const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzcjMbTtrLHPxYSVDm5TWmQdmoM4SWqOk1v2UeUaCjIs4Lz4oKcc7Y_G4IO5KZ60vB9/exec';
        const payload = fs.readFileSync('payload.json', 'utf8');
        const res = await fetch(SCRIPT_URL, {
            method: 'POST',
            body: payload,
            headers: {'Content-Type': 'text/plain'}
        });
        const text = await res.text();
        console.log('Result:', text);
    } catch(e) { console.error(e); }
}
run();
