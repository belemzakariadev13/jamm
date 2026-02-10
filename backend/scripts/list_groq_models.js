#!/usr/bin/env node
const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Load .env fallback
try { require('dotenv').config(); } catch (e) { /* ignore */ }

const key = process.env.GROQ_API_KEY || (() => {
  try {
    const env = fs.readFileSync(path.join(__dirname,'..','.env'),'utf8');
    const m = env.split(/\n/).find(l => l.startsWith('GROQ_API_KEY'));
    return m ? m.split('=')[1].trim() : null;
  } catch (e) { return null; }
})();

if (!key) {
  console.error('No GROQ_API_KEY found in env or .env');
  process.exit(2);
}

(async () => {
  try {
    const url = 'https://api.groq.com/openai/v1/models';
    console.log('Requesting models from', url);
    const r = await axios.get(url, { headers: { Authorization: `Bearer ${key}` }, timeout: 15000 });
    console.log('Models response status:', r.status);
    console.log(JSON.stringify(r.data, null, 2));
  } catch (e) {
    if (e.response) {
      console.error('Model list failed:', e.response.status);
      console.error('Response data:', JSON.stringify(e.response.data, null, 2));
    } else {
      console.error('Model list failed:', e.message);
    }
    process.exit(1);
  }
})();
