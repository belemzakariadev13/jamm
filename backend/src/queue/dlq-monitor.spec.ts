import { DlqMonitorService } from './dlq-monitor.service';

jest.mock('axios');
import axios from 'axios';
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('DlqMonitorService', () => {
  it('sends alert when DLQ count exceeds threshold', async () => {
    const fakeQueue: any = { getJobCounts: jest.fn().mockResolvedValue({ failed: 5 }) };
    const fakeQueueService: any = { getDlqQueue: () => fakeQueue };

    process.env.ALERT_WEBHOOK_URL = 'http://example.local/webhook';
    process.env.DLQ_WARNING_THRESHOLD = '3';
    process.env.DLQ_MONITOR_INTERVAL_MS = '10';
    process.env.ALERT_WEBHOOK_TYPE = 'generic';

    const svc = new DlqMonitorService(fakeQueueService as any);
    // allow the interval to run once
    await svc.onModuleInit();
    // wait 50ms
    await new Promise((r) => setTimeout(r, 50));

    expect(mockedAxios.post).toHaveBeenCalledWith('http://example.local/webhook', expect.objectContaining({ type: 'dlq_threshold' }), expect.anything());

    svc.onModuleDestroy();
  });

  it('sends Slack-formatted alert when configured', async () => {
    const fakeQueue: any = { getJobCounts: jest.fn().mockResolvedValue({ failed: 4 }) };
    const fakeQueueService: any = { getDlqQueue: () => fakeQueue };

    process.env.ALERT_WEBHOOK_URL = 'http://example.local/slack';
    process.env.DLQ_WARNING_THRESHOLD = '2';
    process.env.DLQ_MONITOR_INTERVAL_MS = '10';
    process.env.ALERT_WEBHOOK_TYPE = 'slack';
    process.env.ALERT_ADMIN_URL = 'https://gaya.local/admin/dlq';

    mockedAxios.post.mockClear();

    const svc = new DlqMonitorService(fakeQueueService as any);
    await svc.onModuleInit();
    await new Promise((r) => setTimeout(r, 50));

    expect(mockedAxios.post).toHaveBeenCalledWith('http://example.local/slack', expect.objectContaining({ text: expect.stringContaining('DLQ alert') }), expect.anything());

    svc.onModuleDestroy();
  });

  it('sends PagerDuty payload when configured', async () => {
    const fakeQueue: any = { getJobCounts: jest.fn().mockResolvedValue({ failed: 6 }) };
    const fakeQueueService: any = { getDlqQueue: () => fakeQueue };

    process.env.ALERT_WEBHOOK_URL = 'http://example.local/pd';
    process.env.DLQ_WARNING_THRESHOLD = '1';
    process.env.DLQ_MONITOR_INTERVAL_MS = '10';
    process.env.ALERT_WEBHOOK_TYPE = 'pagerduty';
    process.env.PAGERDUTY_ROUTING_KEY = 'pd-key-123';
    process.env.ALERT_ADMIN_URL = 'https://gaya.local/admin/dlq';

    mockedAxios.post.mockClear();

    const svc = new DlqMonitorService(fakeQueueService as any);
    await svc.onModuleInit();
    await new Promise((r) => setTimeout(r, 50));

    expect(mockedAxios.post).toHaveBeenCalledWith('http://example.local/pd', expect.objectContaining({ routing_key: 'pd-key-123', event_action: 'trigger' }), expect.anything());

    svc.onModuleDestroy();
  });
});