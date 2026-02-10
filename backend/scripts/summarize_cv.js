#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const axios = require('axios');

async function main() {
  const file = process.argv[2] || 'tmp/ai_result_ffc8e9c4-d612-4f3c-9018-cb4b06d3e47c.json';
  const raw = fs.readFileSync(path.join(process.cwd(), file), 'utf8');
  const data = JSON.parse(raw);
  const text = data.jobData.payload.message['stripped-text'].slice(0, 4000);

  // Build request
  const key = process.env.GROQ_API_KEY || (() => { try { const env = fs.readFileSync(path.join(process.cwd(), '.env'),'utf8'); const m = env.split('\n').find(l=>l.startsWith('GROQ_API_KEY')); return m?m.split('=')[1].trim():null } catch(e){return null}})();
  const url = process.env.GROQ_API_URL || 'https://api.groq.com/openai/v1/responses';
  const model = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';

  const messages = [
    { role: 'system', content: 'Vous êtes un assistant qui résume un CV en français.' },
    { role: 'user', content: `Résumé en une phrase du CV ci-dessous:\n\n${text}` }
  ];

  console.log('Sending to Groq...');
  try {
    const resp = await axios.post(url, { model, input: messages, temperature: 0.2, max_output_tokens: 80 }, { headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, timeout: 45000 });
    const content = resp?.data?.output?.find(o=>o.type==='message')?.content?.[0]?.text ?? JSON.stringify(resp.data);
    console.log('GROQ RESPONSE:\n', content);
  } catch (e) {
    console.error('Call failed:', e.response ? e.response.data : e.message);
    process.exit(1);
  }
}

main();
