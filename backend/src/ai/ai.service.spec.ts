import { AiService } from './ai.service';
import axios from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('AiService', () => {
  const OLD_ENV = process.env;
  beforeEach(() => {
    jest.resetModules();
    process.env = { ...OLD_ENV, OPENROUTER_API_KEY: 'test-key' };
  });
  afterAll(() => {
    process.env = OLD_ENV;
  });

  it('parses valid JSON response and returns validated result', async () => {
    const svc = new AiService();
    const apiResponse = {
      data: { choices: [{ message: { content: JSON.stringify({ application_id: 'a1', score: 85.5, confidence: 0.9 }) } }] },
    } as any;
    mockedAxios.post.mockResolvedValueOnce(apiResponse);

    const out = await svc.score({ application_id: 'a1', job_offer: {}, cv: { text: 'x' } });
    expect(out.score).toBe(85.5);
    expect(out.application_id).toBe('a1');
  });

  it('extracts JSON substring from noisy model output', async () => {
    const svc = new AiService();
    const content = 'Some preamble. {"application_id":"a2","score":42} Some trailing text.';
    const apiResponse = { data: { choices: [{ message: { content } }] } } as any;
    mockedAxios.post.mockResolvedValueOnce(apiResponse);

    const out = await svc.score({ application_id: 'a2', job_offer: {}, cv: { text: 'y' } });
    expect(out.score).toBe(42);
    expect(out.application_id).toBe('a2');
  });

  it('falls back to mock on invalid model output', async () => {
    const svc = new AiService();
    const apiResponse = { data: { choices: [{ message: { content: 'NOT JSON AT ALL' } }] } } as any;
    mockedAxios.post.mockResolvedValueOnce(apiResponse);

    const out = await svc.score({ application_id: 'a3', job_offer: {}, cv: { text: 'z' } });
    expect(out).toHaveProperty('score');
    expect(typeof out.score).toBe('number');
  });

  it('uses GROQ env and sends Authorization header', async () => {
    // Ensure GROQ env is preferred
    process.env.GROQ_API_KEY = 'groq-test-key';
    process.env.GROQ_API_URL = 'https://api.groq.com/openai/v1/responses';
    const svc = new AiService();

    const apiResponse = { data: { choices: [{ message: { content: JSON.stringify({ application_id: 'g1', score: 77 }) } }] } } as any;
    mockedAxios.post.mockResolvedValueOnce(apiResponse);

    const out = await svc.score({ application_id: 'g1', job_offer: {}, cv: { text: 'groq test' } });
    expect(out.score).toBe(77);
    // The file contains other tests which also call axios; assert that at least one of the calls used the GROQ Authorization header
    const calls = mockedAxios.post.mock.calls as any[];
    const found = calls.some(c => c[2]?.headers?.Authorization === `Bearer ${process.env.GROQ_API_KEY}`);
    expect(found).toBeTruthy();
  });
});
