(async () => {
  // Use puppeteer from backend node_modules
  const puppeteer = require('../backend/node_modules/puppeteer');
  const fetch = require('node-fetch');

  const FRONT_URL = process.env.FRONT_URL || 'http://localhost:4200';
  const API_URL = process.env.API_URL || 'http://localhost:3000';

  // Login via API to get token and recruiter info
  console.log('Logging in via API...');
  const res = await fetch(`${API_URL}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'admin@test.com', password: 'admin123' }) });
  if (!res.ok) {
    console.error('Login failed', await res.text());
    process.exit(1);
  }
  const payload = await res.json();
  const token = payload.accessToken;
  const recruiter = payload.recruiter;
  console.log('Got token, recruiter id:', recruiter.id);

  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  // Capture console logs from page
  page.on('console', msg => console.log('[page]', msg.type(), msg.text()));

  // Capture requests/responses for POST /api/jobs
  page.on('request', req => {
    if (req.url().includes('/api/jobs') && req.method() === 'POST') {
      console.log('[network] Request:', req.method(), req.url(), 'postData:', req.postData());
    }
  });
  page.on('response', async res => {
    if (res.url().includes('/api/jobs') && res.request().method() === 'POST') {
      console.log('[network] Response', res.status(), await res.text());
    }
  });

  // Set token and recruiter in localStorage
  await page.goto('about:blank');
  await page.evaluateOnNewDocument((token, recruiter) => {
    try {
      localStorage.setItem('gaya_access_token', token);
      localStorage.setItem('gaya_recruiter', JSON.stringify(recruiter));
      console.log('localStorage set in page context');
    } catch (e) { console.error('localStorage set failed', e); }
  }, token, recruiter);

  // Navigate to a served page (connexion) and then perform a client-side route change to /creer-offre
  console.log('Navigating to', FRONT_URL + '/connexion');
  await page.goto(FRONT_URL + '/connexion', { waitUntil: 'networkidle0', timeout: 30000 });

  // Client-side navigation to /creer-offre using history API (avoids server 404)
  console.log('Performing client-side navigation to /creer-offre');
  await page.evaluate(() => {
    history.pushState({}, '', '/creer-offre');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });

  // Wait for form fields
  await page.waitForSelector('#job-title', { timeout: 10000 });
  await page.type('#job-title', 'Puppeteer Test Job');
  await page.type('textarea[name="rawDescription"]', 'This job was created by a headless test.');

  // Click the create button (onCreateClick wrapper attached)
  console.log('Clicking create button...');
  await page.click('button[onclick]');

  // Wait a bit to capture network/console
  await page.waitForTimeout(3000);

  await browser.close();
  console.log('Done.');
})();