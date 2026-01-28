import axios from 'axios';

// Mock pdf-parse to avoid native canvas dependencies in tests
jest.mock('pdf-parse', () => {
  return jest.fn(async (buffer: Buffer) => ({ text: 'mocked pdf text' }));
});

// Mock tesseract to avoid heavy native work in tests
jest.mock('tesseract.js', () => ({
  createWorker: jest.fn(async () => ({
    load: async () => {},
    loadLanguage: async () => {},
    initialize: async () => {},
    recognize: async (buf: Buffer) => ({ data: { text: 'mocked ocr text' } }),
    terminate: async () => {},
  })),
}));

// Mock axios.get to avoid external network calls in e2e
jest.spyOn(axios, 'get').mockImplementation(async (url: string, opts: any) => {
  // Return a small PDF-like buffer; pdf-parse is mocked anyway
  return { data: Buffer.from('%PDF-1.4\n%mock') } as any;
});
