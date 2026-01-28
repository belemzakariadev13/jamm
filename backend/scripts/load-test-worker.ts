import { Queue } from 'bullmq';

async function run() {
  const queue = new Queue('cv-processing', { connection: { url: process.env.REDIS_URL || 'redis://127.0.0.1:6379' } });
  const total = Number(process.env.LOAD_TEST_JOBS ?? 1000);
  const concurrency = Number(process.env.LOAD_TEST_BATCH ?? 50);
  console.log(`Enqueueing ${total} jobs`);
  for (let i = 0; i < total; i++) {
    await queue.add('process-cv', { jobId: `lt-${Date.now()}-${i}`, payload: { message: { 'stripped-text': 'test cv content' }, attachments: [] } }, { removeOnComplete: true, removeOnFail: false });
    if (i % concurrency === 0) console.log(`Enqueued ${i}`);
  }
  console.log('Done');
  await queue.close();
}

run().catch((e)=>{ console.error(e); process.exit(1); });
