import { AdminService } from './admin.service';

describe('AdminService', () => {
  it('requeues dlq entry', async () => {
    const fakeDb: any = { prisma: { dlqEntries: { findUnique: jest.fn().mockResolvedValue({ id: 'd1', payload: { data: { jobId: 'j1' } }, originalJobId: 'j1' }, ), update: jest.fn().mockResolvedValue({}), findMany: jest.fn(), count: jest.fn() } } };
    const fakeQueue: any = { enqueueCV: jest.fn().mockResolvedValue('job-new') };
    const svc = new AdminService(fakeDb as any, fakeQueue as any);

    const jobId = await svc.requeueDlqEntry('d1');
    expect(jobId).toBe('job-new');
    expect(fakeQueue.enqueueCV).toHaveBeenCalled();
  });
});