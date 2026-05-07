/**
 * Generation task queue using BullMQ + Redis.
 * For development, provides a simple in-memory queue fallback.
 * In production, Redis is required for persistent task queuing.
 */

type TaskHandler = (job: GenerationJob) => Promise<any>;

export interface GenerationJob {
  id: string;
  type: 'image-upscale' | 'image-outpaint' | 'image-generate' | 'video-generate';
  data: Record<string, any>;
  nodeId: string;
  userId?: string;
  createdAt: Date;
}

type JobStatus = 'queued' | 'processing' | 'completed' | 'failed';

interface JobRecord {
  job: GenerationJob;
  status: JobStatus;
  progress: number;
  result?: any;
  error?: string;
}

/**
 * Simple in-memory generation queue for development.
 * Replace with BullMQ + Redis for production.
 */
class InMemoryGenerationQueue {
  private jobs: Map<string, JobRecord> = new Map();
  private handlers: Map<string, TaskHandler> = new Map();
  private processing = false;

  registerHandler(type: string, handler: TaskHandler): void {
    this.handlers.set(type, handler);
  }

  async addJob(job: GenerationJob): Promise<string> {
    this.jobs.set(job.id, {
      job,
      status: 'queued',
      progress: 0,
    });

    console.log(`[Queue] Job added: ${job.id} (${job.type})`);

    // Start processing if not already running
    if (!this.processing) {
      this.processNext();
    }

    return job.id;
  }

  private async processNext(): Promise<void> {
    this.processing = true;

    for (const [id, record] of this.jobs) {
      if (record.status !== 'queued') continue;

      record.status = 'processing';
      const handler = this.handlers.get(record.job.type);

      if (!handler) {
        record.status = 'failed';
        record.error = `No handler registered for type: ${record.job.type}`;
        continue;
      }

      try {
        record.result = await handler(record.job);
        record.status = 'completed';
        record.progress = 100;
        console.log(`[Queue] Job completed: ${id}`);
      } catch (error: any) {
        record.status = 'failed';
        record.error = error.message;
        console.error(`[Queue] Job failed: ${id}`, error.message);
      }
    }

    this.processing = false;
  }

  getJobStatus(jobId: string): JobRecord | undefined {
    return this.jobs.get(jobId);
  }

  async cancelJob(jobId: string): Promise<boolean> {
    const record = this.jobs.get(jobId);
    if (record && record.status === 'queued') {
      record.status = 'failed';
      record.error = 'Cancelled by user';
      return true;
    }
    return false;
  }

  getStats(): { queued: number; processing: number; completed: number; failed: number } {
    const stats = { queued: 0, processing: 0, completed: 0, failed: 0 };
    this.jobs.forEach((r) => {
      stats[r.status]++;
    });
    return stats;
  }
}

// Singleton instance
export const generationQueue = new InMemoryGenerationQueue();

/**
 * Helper to add a generation job to the queue.
 */
export async function addToGenerationQueue(
  type: GenerationJob['type'],
  data: Record<string, any>,
  nodeId: string,
  userId?: string
): Promise<string> {
  const job: GenerationJob = {
    id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    data,
    nodeId,
    userId,
    createdAt: new Date(),
  };

  return generationQueue.addJob(job);
}

/**
 * Update job progress (called by handlers).
 */
export async function updateJobProgress(
  jobId: string,
  progress: number,
  stage?: string
): Promise<void> {
  const record = generationQueue.getJobStatus(jobId);
  if (record) {
    record.progress = progress;
  }
}
