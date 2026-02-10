#!/usr/bin/env node
const axios = require('axios');
// Try to load dotenv if present, otherwise fall back to simple .env parse
try {
  require('dotenv').config();
} catch (e) {
  const fs = require('fs');
  const p = require('path');
  const envPath = p.join(__dirname, '..', '.env');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    content.split(/\r?\n/).forEach(line => {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|(.*))\s*$/i);
      if (m) {
        const key = m[1];
        const val = m[2] ?? m[3] ?? m[4] ?? '';
        if (!process.env[key]) process.env[key] = val;
      }
    });
  }
}

async function main() {
  const key = process.env.GROQ_API_KEY;
  const url = process.env.GROQ_API_URL || 'https://api.groq.com/openai/v1/responses';
  const model = process.env.GROQ_MODEL || 'groq-1';

  if (!key) {
    console.error('GROQ_API_KEY not set in environment. Aborting.');
    process.exit(2);
  }

  const messages = [
    { role: 'system', content: 'You are a helpful assistant that answers comments in French.' },
    { role: 'user', content: "Merci pour votre retour — peux-tu résumer en une phrase ?" },
  ];

  try {
    console.log('Sending request to GROQ...');
    const resp = await axios.post(
      url,
      { model, input: messages, temperature: 0.2, max_output_tokens: 200 },

      { headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, timeout: 30000 }
    );

    const content = resp?.data?.choices?.[0]?.message?.content ?? resp?.data?.choices?.[0]?.text ?? JSON.stringify(resp.data);
    console.log('Received response content:');
    console.log(content);

    // Try to print parsed JSON if content is JSON
    try {
      const parsed = JSON.parse(content);
      console.log('Parsed JSON response:', parsed);
    } catch (e) {
      // not JSON, ignore
    }
  } catch (err) {
    console.error('GROQ request failed:', err?.message || err);
    if (err?.response) {
      console.error('Response status:', err.response.status);
      console.error('Response data:', err.response.data);
    }
    process.exit(1);
  }
}

main();
