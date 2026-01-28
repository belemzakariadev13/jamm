import express from 'express';
import fs from 'fs';
import path from 'path';

const fixturesPath = path.resolve(__dirname, '../docs/mock-fixtures.json');
const fixtures = fs.existsSync(fixturesPath) ? JSON.parse(fs.readFileSync(fixturesPath, 'utf8')) : {};

const app = express();
app.use(express.json());

app.post('/auth/login', (req, res) => {
  const { email } = req.body || {};
  const rec = (fixtures.recruiters || []).find((r: any) => r.email === email);
  if (!rec) return res.status(401).json({ error: 'invalid credentials' });
  return res.status(201).json({ accessToken: `mock-access-${rec.id}`, refreshToken: `mock-refresh-${rec.id}`, recruiter: rec });
});

app.post('/auth/refresh', (req, res) => {
  const { refreshToken } = req.body || {};
  if (!refreshToken) return res.status(400).json({ error: 'missing refreshToken' });
  // echo new tokens
  return res.status(201).json({ accessToken: `mock-access-${Date.now()}`, refreshToken: `mock-refresh-${Date.now()}` });
});

app.get('/candidates', (req, res) => {
  return res.json(fixtures.candidates || []);
});
app.get('/candidates/:id', (req, res) => {
  const c = (fixtures.candidates || []).find((x: any) => x.id === req.params.id);
  if (!c) return res.status(404).json({ error: 'not found' });
  c.applications = (fixtures.applications || []).filter((a: any) => a.candidateId === c.id).map((a: any) => ({ id: a.id }));
  return res.json(c);
});

app.get('/applications', (req, res) => {
  return res.json(fixtures.applications || []);
});
app.get('/applications/:id', (req, res) => {
  const a = (fixtures.applications || []).find((x: any) => x.id === req.params.id);
  if (!a) return res.status(404).json({ error: 'not found' });
  const cand = (fixtures.candidates || []).find((c: any) => c.id === a.candidateId) || null;
  return res.json({ ...a, candidate: cand });
});

app.get('/jobs/:id/status', (req, res) => {
  const js = (fixtures.jobStatus || {})[req.params.id];
  if (js) return res.json(js);
  return res.json({ jobId: req.params.id, status: 'PENDING' });
});

app.get('/files/:id', (req, res) => {
  const url = (fixtures.files || {})[req.params.id];
  if (!url) return res.status(404).json({ error: 'not found' });
  return res.json({ url });
});

const port = process.env.MOCK_PORT || 4000;
app.listen(port, () => console.log(`Light mock server listening on http://localhost:${port}`));
