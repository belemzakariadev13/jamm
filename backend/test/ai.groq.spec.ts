import { AiService } from '../src/ai/ai.service';
import axios from 'axios';

jest.mock('axios');

describe('AiService (Groq integration)', () => {
  const OLD_ENV = process.env;
  beforeEach(() => {
    jest.resetModules();
    process.env = { ...OLD_ENV };
    process.env.GROQ_API_KEY = 'test-groq-key';
    process.env.GROQ_API_URL = 'https://api.groq.com/openai/v1/responses';
    process.env.GROQ_MODEL = 'llama-3.1-8b-instant';
    process.env.GROQ_MODEL = 'groq-1';
  });

  afterEach(() => {
    process.env = OLD_ENV;
    jest.resetAllMocks();
  });

  it('should call Groq and return parsed score object', async () => {
    const fakeResponse = {
      data: {
        choices: [
          {
            message: {
              content: JSON.stringify({
                application_id: 'app-123',
                score: 85.5,
                confidence: 0.92,
                summary: 'Good match',
                extracted: { first_name: 'Jane', last_name: 'Doe', email: 'jane@example.com', phone: null, total_experience_years: 5 },
                breakdown: { skills_match: 80, experience_match: 90 },
                raw_report: 'details',
              }),
            },
          },
        ],
      },
    };

    (axios.post as jest.Mock).mockResolvedValueOnce(fakeResponse);

    const ai = new AiService();

    const payload = { application_id: 'app-123', job_offer: {}, cv: { text: 'Some CV text' } };
    const result: any = await ai.score(payload);

    expect(axios.post).toHaveBeenCalledTimes(1);
    const callArgs = (axios.post as jest.Mock).mock.calls[0];
    // Verify headers include Authorization with Bearer token
    expect(callArgs[2]?.headers?.Authorization).toBe(`Bearer ${process.env.GROQ_API_KEY}`);

    expect(result).toHaveProperty('score', 85.5);
    expect(result).toHaveProperty('confidence', 0.92);
    expect(result.extracted).toHaveProperty('first_name', 'Jane');
    expect(result.extracted).toHaveProperty('email', 'jane@example.com');
  });
});
