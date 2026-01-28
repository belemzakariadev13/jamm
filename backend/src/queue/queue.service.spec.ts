import { QueueService } from './queue.service';
import axios from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

// mock pdf-parse function
jest.mock('pdf-parse', () => jest.fn());
const mockedPdfParse = require('pdf-parse') as jest.Mock;

// mock tesseract to avoid heavy ops
jest.mock('tesseract.js', () => ({ createWorker: jest.fn().mockResolvedValue({ load: jest.fn(), loadLanguage: jest.fn(), initialize: jest.fn(), recognize: jest.fn().mockResolvedValue({ data: { text: 'OCR text' } }), terminate: jest.fn() }) }));

describe('QueueService', () => {
  it('should enqueue and return job id', async () => {
    const fakeAi = { score: jest.fn().mockResolvedValue({ score: 42 }) } as any;
    const svc = new QueueService(fakeAi);

    // inject a fake queue with add() mocked
    (svc as any).queue = { add: jest.fn().mockResolvedValue({ id: 'job-123' }) };

    const id = await svc.enqueueCV({ jobId: 'job-123', meta: {} });
    expect(id).toBe('job-123');
    expect((svc as any).queue.add).toHaveBeenCalledWith('process-cv', expect.objectContaining({ jobId: 'job-123' }), expect.objectContaining({ attempts: 3 }));
  });

  it('should download attachment and extract pdf text then call ai.score', async () => {
    const fakeAi = { score: jest.fn().mockResolvedValue({ score: 99 }) } as any;
    const svc = new QueueService(fakeAi);

    // fake PDF buffer
    const pdfBuffer = Buffer.from('%PDF-1.4 test');
    mockedAxios.get.mockResolvedValueOnce({ data: pdfBuffer });
    mockedPdfParse.mockResolvedValueOnce({ text: 'Extracted PDF text' });

    const jobData = {
      jobId: 'job-pdf',
      payload: { message: { attachments: [{ url: 'http://example.com/cv.pdf', filename: 'cv.pdf' }] } },
    };

    // attach dbService mock to the instance so processJob can persist
    (svc as any).dbService = { upsertCandidateByEmail: jest.fn().mockResolvedValue({ id: 'cand-1' }), createApplication: jest.fn().mockResolvedValue({ id: 'app-1' }), createAnalysisLog: jest.fn().mockResolvedValue({ id: 'log-1' }) };

    await svc.processJob(jobData as any);

    expect(fakeAi.score).toHaveBeenCalledWith(expect.objectContaining({ cv: expect.objectContaining({ text: 'Extracted PDF text' }) }));
    expect((svc as any).dbService.upsertCandidateByEmail).toHaveBeenCalled();
    expect((svc as any).dbService.createApplication).toHaveBeenCalled();
  });

  it('should move job to dlq with metadata', async () => {
    const fakeAi = { score: jest.fn().mockResolvedValue({ score: 99 }) } as any;
    const svc = new QueueService(fakeAi);

    (svc as any).dlqQueue = { add: jest.fn().mockResolvedValue({ id: 'dlq-1' }) };

    await svc.moveToDlq('orig-1', { foo: 'bar' }, 'network error', 3);

    expect((svc as any).dlqQueue.add).toHaveBeenCalledWith('dlq', expect.objectContaining({ originalJobId: 'orig-1', failedReason: 'network error', attemptsMade: 3 }));
  });
});
