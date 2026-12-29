const fs = require('fs');
const path = require('path');

const apiBase = String(process.env.API_BASE_URL || process.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');

const targetPath = path.join(__dirname, '..', 'public', 'config.js');
const content = `// Auto-generated at build time for Vercel deployment\nwindow.POLICE360_API_BASE = ${JSON.stringify(apiBase)};\n`;

fs.writeFileSync(targetPath, content, 'utf8');
console.log(`Generated public/config.js (API_BASE_URL=${apiBase || '<same-origin>'})`);
