(async () => {
  const puppeteer = require('../backend/node_modules/puppeteer');
  const fetch = require('node-fetch');

  const FRONT_URL = process.env.FRONT_URL || 'http://localhost:4200';
  const API_URL = process.env.API_URL || 'http://localhost:3000';

  console.log('Logging in via API...');
  const res = await fetch(`${API_URL}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'admin@test.com', password: 'admin123' }) });
  if (!res.ok) { console.error('Login failed', await res.text()); process.exit(1); }
  const payload = await res.json();
  const token = payload.accessToken;
  // Some servers set the refresh token as an HttpOnly cookie and do not return it in the body.
  // Try to extract it from the Set-Cookie header if present.
  const setCookieHeader = (res.headers && (res.headers.get && res.headers.get('set-cookie'))) || (res.headers && res.headers.raw && res.headers.raw && res.headers.raw()['set-cookie'] && res.headers.raw()['set-cookie'][0]);
  let refresh = undefined;
  if (setCookieHeader) {
    const m = setCookieHeader.match(/gaya_refresh_token=([^;]+)/);
    if (m) refresh = m[1];
  }
  if (!refresh) refresh = payload.refreshToken;
  const recruiter = payload.recruiter;

  console.log('Got tokens/cookies. Simulating expired accessToken by removing it and keeping refresh token only.');

  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  page.on('console', msg => console.log('[page]', msg.type(), msg.text()));

  // Listen for navigation debug lines
  page.on('request', req => {
    if (req.url().includes('/api/auth/refresh')) console.log('[network] refresh request detected');
  });
  page.on('response', async res => {
    if (res.url().includes('/api/auth/refresh')) console.log('[network] refresh response', res.status(), await res.text().catch(() => 'no-body'));
  });

  await page.goto('about:blank');
  // Set a refresh cookie in the page context so the browser will send it on requests.
  // Note: we can't set HttpOnly from JS; for the test it's acceptable to set a normal cookie so fetch() sends it.
  // Use Path=/ so the cookie is visible to pages at any path (document.cookie) during tests
  const cookieStr = `gaya_refresh_token=${refresh}; Path=/; SameSite=Lax; Expires=${new Date(Date.now() + 60 * 60 * 24 * 90 * 1000).toUTCString()}`;
  await page.evaluateOnNewDocument((c) => {
    try {
      document.cookie = c;
      console.log('document.cookie set for refresh');
    } catch (e) { console.error('failed to set cookie', e); }
  }, cookieStr);

  await page.evaluateOnNewDocument((rec) => {
    try {
      // Simulate access token expired: remove access token; keep recruiter info in localStorage
      localStorage.removeItem('gaya_access_token');
      localStorage.removeItem('gaya_refresh_token');
      localStorage.setItem('gaya_recruiter', JSON.stringify(rec));
      console.log('localStorage set: recruiter present, access token removed; cookie configured');
    } catch (e) { console.error('localStorage set failed', e); }
  }, recruiter);

  console.log('Navigating to /connexion then client navigate to /offres');
  await page.goto(FRONT_URL + '/connexion', { waitUntil: 'networkidle0', timeout: 30000 });
  await page.evaluate(() => { history.pushState({}, '', '/offres'); window.dispatchEvent(new PopStateEvent('popstate')); });

  // Wait for app logs about refresh
  await page.waitForTimeout(3000);

  console.log('Reloading the page to test persistence...');
  await page.reload({ waitUntil: ['networkidle0'], timeout: 30000 });

  await page.waitForTimeout(3000);

  console.log('Done. Closing browser.');
  await browser.close();
})();