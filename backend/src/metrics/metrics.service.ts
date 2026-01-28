import { Injectable, Logger } from '@nestjs/common';
import { collectDefaultMetrics, Registry, Counter, Histogram, Gauge } from 'prom-client';

@Injectable()
export class MetricsService {
  private readonly logger = new Logger(MetricsService.name);
  public readonly registry: Registry;
  public readonly jobsProcessed: Counter<string>;
  public readonly jobsFailed: Counter<string>;
  public readonly jobDurationSeconds: Histogram<string>;
  public readonly dlqGauge: Gauge<string>;

  constructor() {
    this.registry = new Registry();
    collectDefaultMetrics({ register: this.registry });

    this.jobsProcessed = new Counter({ name: 'jobs_processed_total', help: 'Total processed jobs', registers: [this.registry] });
    this.jobsFailed = new Counter({ name: 'jobs_failed_total', help: 'Total failed jobs', registers: [this.registry] });
    this.jobDurationSeconds = new Histogram({ name: 'job_duration_seconds', help: 'Job processing time', buckets: [0.1, 0.5, 1, 2, 5, 10], registers: [this.registry] });
    this.dlqGauge = new Gauge({ name: 'dlq_entries', help: 'Number of entries in DLQ', registers: [this.registry] });

    this.logger.log('MetricsService initialized');
  }

  async metrics() {
    return this.registry.metrics();
  }
}
