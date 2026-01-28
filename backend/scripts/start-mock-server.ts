import express from 'express';
import fs from 'fs';

let OpenAPIBackend: any;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  OpenAPIBackend = require('openapi-backend').default || require('openapi-backend');
} catch (err) {
  console.error('openapi-backend not installed; mock server unavailable');
  process.exit(1);
}

async function start() {
  const api = new OpenAPIBackend({ definition: JSON.parse(fs.readFileSync('./docs/openapi.json', 'utf8')) as any, quick: true });
  const fixtures = fs.existsSync('./docs/mock-fixtures.json') ? JSON.parse(fs.readFileSync('./docs/mock-fixtures.json','utf8')) : {};

  api.register({
    notFound: (c, req, res) => res.status(404).json({ error: 'not found' }),
    validationFail: (c, req, res) => res.status(400).json({ error: 'validation failed', details: c.validation.errors }),
    notImplemented: (c, req, res) => res.status(501).json({ error: 'not implemented' }),
  });

  // Custom handlers that return fixtures for common operations
  api.register('auth_login', (c, req, res) => {
    const body = req.body || {};
    const rec = (fixtures.recruiters || []).find((r: any) => r.email === body.email);
    if (!rec) return res.status(401).json({ error: 'invalid credentials' });
    return res.status(201).json({ accessToken: `mock-access-${rec.id}`, refreshToken: `mock-refresh-${rec.id}`, recruiter: rec });
  });

  api.register('candidates_list', (c, req, res) => {
    const page = Number(req.query.page || 1);
    const per = 20;
    const all = fixtures.candidates || [];
    const items = all.slice((page-1)*per, page*per);
    return res.status(200).json(items);
  });

  api.register('applications_list', (c, req, res) => {
    const page = Number(req.query.page || 1);
    const per = 20;
    const all = fixtures.applications || [];
    const items = all.slice((page-1)*per, page*per);
    return res.status(200).json(items);
  });

  api.register('job_status', (c, req, res) => {
    const id = req.params.id;
    const js = fixtures.jobStatus && fixtures.jobStatus[id];
    if (js) return res.status(200).json(js);
    return res.status(200).json({ jobId: id, status: 'PENDING' });
  });

  api.register('files_get', (c, req, res) => {
    const id = req.params.id;
    const url = fixtures.files && fixtures.files[id];
    if (!url) return res.status(404).json({ error: 'not found' });
    return res.status(200).json({ url });
  });

  // Fallback to OpenAPI mock if nothing else matches
  api.register('mock', (c, req, res) => {
    const mock = api.mockResponseForOperation(c.operation.operationId) || {};
    res.status(200).json(mock);
  });

  await api.init();

  const app = express();
  app.use(express.json());
  app.use((req, res) => api.handleRequest(req, req, res));

  const port = process.env.MOCK_PORT || 4000;
  app.listen(port, () => console.log(`OpenAPI mock server listening on ${port}`));
}

start().catch((e) => { console.error(e); process.exit(1); });
