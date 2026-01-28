import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { QueueService } from './queue.service';
import axios from 'axios';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class DlqMonitorService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DlqMonitorService.name);
  private intervalId: NodeJS.Timeout | null = null;
  constructor(private readonly queueService: QueueService, private readonly metricsService?: MetricsService) {}

  async onModuleInit() {
    if (process.env.OPENAPI_MODE === 'true') {
      this.logger.log('OPENAPI_MODE=true — skipping DLQ monitor');
      return;
    }

    const webhook = process.env.ALERT_WEBHOOK_URL;
    const threshold = Number(process.env.DLQ_WARNING_THRESHOLD ?? 1);
    const intervalMs = Number(process.env.DLQ_MONITOR_INTERVAL_MS ?? 30_000);
    if (!webhook) {
      this.logger.log('DLQ monitor disabled (no ALERT_WEBHOOK_URL)');
      return;
    }

    this.logger.log(`Starting DLQ monitor (threshold=${threshold}, intervalMs=${intervalMs})`);
    this.intervalId = setInterval(async () => {
      try {
        const dlq = this.queueService.getDlqQueue();
        if (!dlq) return;
        // use getJobCounts if available, else fallback to count
        let count = 0 as number;
        if (typeof (dlq as any).getJobCounts === 'function') {
          const counts = await (dlq as any).getJobCounts();
          count = counts?.failed ?? counts?.waiting ?? Object.values(counts || {}).reduce((a: number, b: number) => a + (b as number), 0);
        } else if (typeof (dlq as any).count === 'function') {
          count = await (dlq as any).count();
        }

        if (count >= threshold) {
          this.logger.warn(`DLQ size ${count} >= threshold ${threshold}, sending alert to ${webhook}`);
          const type = (process.env.ALERT_WEBHOOK_TYPE ?? 'generic').toLowerCase();
          const adminUrl = process.env.ALERT_ADMIN_URL ?? '';
          try {
            // update gauge for visibility
            try { const metrics: any = (this as any).queueService?.metricsService ?? (this as any).metricsService; if (metrics) metrics.dlqGauge.set(count); } catch(_){}

            if (type === 'slack') {
              // Slack incoming webhook: send a human-friendly message and an actionable link
              const text = `⚠️ *DLQ alert*: ${count} entries (threshold ${threshold}). ${adminUrl ? `Open <${adminUrl}|DLQ Admin>` : ''}`;
              await axios.post(webhook, { text }, { timeout: 10_000 });
            } else if (type === 'pagerduty') {
              // PagerDuty Events API v2 simplified (routing key must be provided)
              const routingKey = process.env.PAGERDUTY_KEY ?? process.env.PAGERDUTY_ROUTING_KEY;
              const pdPayload: any = {
                routing_key: routingKey,
                event_action: 'trigger',
                payload: {
                  summary: `DLQ size ${count} >= ${threshold}`,
                  source: 'gaya-backend',
                  severity: 'error',
                },
              };
              if (adminUrl) pdPayload.payload.links = [{ href: adminUrl, text: 'DLQ Admin' }];
              await axios.post(webhook, pdPayload, { timeout: 10_000 });
            } else {
              await axios.post(webhook, { type: 'dlq_threshold', count, threshold, timestamp: new Date().toISOString(), adminUrl: adminUrl || undefined }, { timeout: 10_000 });
            }
          } catch (e: any) {
            this.logger.error('Failed to send DLQ alert', e?.message ?? e);
          }
        }
      } catch (e: any) {
        this.logger.error('DLQ monitor check failed', e?.message ?? e);
      }
    }, intervalMs);
  }

  onModuleDestroy() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}
