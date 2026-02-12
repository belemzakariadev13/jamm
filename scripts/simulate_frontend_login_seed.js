(async () => {
  const puppeteer = require('../backend/node_modules/puppeteer');
  const FRONT_URL = process.env.FRONT_URL || 'http://localhost:4200';

  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  page.on('console', msg => console.log('[page]', msg.type(), msg.text()));

  page.on('request', req => {
    if (req.url().includes('/api/auth/login') && req.method() === 'POST') {
      console.log('[network] Request:', req.method(), req.url(), 'postData:', req.postData());
    }
  });
  page.on('response', async res => {
    if (res.url().includes('/api/auth/login')) {
      console.log('[network] Response', res.status(), await res.text().catch(() => 'no-body'));
    }
  });

  await page.goto(FRONT_URL + '/connexion', { waitUntil: 'networkidle0', timeout: 30000 });

  await page.waitForSelector('#email');
  await page.type('#email', 'seed@seed.co');
  await page.type('#password', 'seed123');

  // Submit the form
  await page.click('button[type="submit"]');

  // Wait for potential navigation or network calls
  await page.waitForTimeout(3000);

  await browser.close();
  console.log('Done.');
})();