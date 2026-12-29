// Restores the binary logo before deploying the commercial Worker.
import fs from 'node:fs';
const source = new URL('./peaceful-motors-logo.webp.b64', import.meta.url);
const target = new URL('./public/assets/peaceful-motors-logo.webp', import.meta.url);
fs.mkdirSync(new URL('./public/assets/', import.meta.url), { recursive: true });
fs.writeFileSync(target, fs.readFileSync(source, 'utf8').trim(), 'base64');
console.log('Restored public/assets/peaceful-motors-logo.webp');
