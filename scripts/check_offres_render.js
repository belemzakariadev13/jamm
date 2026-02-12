(async () => {
  const puppeteer = require('../backend/node_modules/puppeteer');
  const FRONT_URL = process.env.FRONT_URL || 'http://localhost:4200';

  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  page.on('console', msg => console.log('[page]', msg.type(), msg.text()));
  page.on('request', req => { if (req.url().includes('/api/jobs')) console.log('[network] Request:', req.method(), req.url()); });
  page.on('response', async res => { if (res.url().includes('/api/jobs')) console.log('[network] Response', res.status(), await res.text().catch(()=>"no-body")); });

  console.log('Navigating to /offres');
  await page.goto(FRONT_URL + '/offres', { waitUntil: 'networkidle0', timeout: 30000 });

  // Wait until the component indicates we are in a browser and jobs are loaded (poll with timeout)
  const start = Date.now();
  const timeoutMs = 10000;
  let compInfo = null;
  while (Date.now() - start < timeoutMs) {
    compInfo = await page.evaluate(() => {
      try {
        const appEl = document.querySelector('app-offres-emplois');
        const comp = window.ng && window.ng.getComponent ? window.ng.getComponent(appEl) : null;
        if (!comp) return null;
        return { isBrowser: !!comp.isBrowser, jobsLength: (comp.jobs || []).length };
      } catch (err) { return null; }
    });
    if (compInfo && compInfo.isBrowser && compInfo.jobsLength > 0) break;
    await page.waitForTimeout(250);
  }

  console.log('Component info after wait:', compInfo);

  // DEBUG: snapshot small preview of component HTML to inspect what was rendered
  const compHtmlPreview = await page.evaluate(() => {
    const el = document.querySelector('app-offres-emplois');
    return el ? (el.innerHTML || '').slice(0, 2000) : null;
  });
  console.log('component HTML preview (first 2k chars):', compHtmlPreview);

  const compJobsLength = compInfo ? compInfo.jobsLength : null;

  // Wait for DOM to reflect the jobs (in case Angular needs extra ticks). Poll for .group elements.
  const domStart = Date.now();
  const domTimeout = 5000;
  let domCount = 0;
  let displayedCountText = null;
  while (Date.now() - domStart < domTimeout) {
    const res = await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll('.group'));
      const countEl = document.querySelector('div.mt-2 strong');
      const displayedCount = countEl ? countEl.textContent?.trim() : null;
      return { domCount: els.length, displayedCount };
    });
    domCount = res.domCount;
    displayedCountText = res.displayedCount;
    if (domCount && domCount > 0) break;
    await page.waitForTimeout(200);
  }

  const jobCount = { domCount, displayedCount: displayedCountText };

  console.log('Component jobs length:', compJobsLength);
  console.log('Jobs rendered in DOM:', jobCount.domCount, 'Displayed count text:', jobCount.displayedCount);

  // Optionally print first 8 titles
  const titles = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.group h3')).slice(0,8).map(e => e.textContent?.trim());
  });
  console.log('First job titles:', titles);

  // Print all titles rendered (for completeness)
  const allTitles = await page.evaluate(() => Array.from(document.querySelectorAll('.group h3')).map(e => e.textContent?.trim()));
  console.log('All rendered titles count:', allTitles.length);

  // Fail fast for CI/E2E: ensure component has jobs and DOM rendered groups
  const success = (compJobsLength && compJobsLength > 0) && (jobCount.domCount && jobCount.domCount > 0);
  if (!success) {
    console.error('E2E failed: component jobs length or DOM group count is zero', { compJobsLength, domCount: jobCount.domCount, displayedCount: jobCount.displayedCount });
    await browser.close();
    process.exit(2);
  }

  console.log('E2E success: jobs rendered in DOM');

  await browser.close();
  process.exit(0);
})();