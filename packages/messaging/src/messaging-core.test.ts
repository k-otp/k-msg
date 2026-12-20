/**
 * Tests for messaging-core package
 */

import { describe, expect, spyOn, test } from "bun:test";
import { logger, ok, type SendInput } from "@k-msg/core";
import { TemplatePersonalizer, TemplateVariableUtils } from "@k-msg/template";
import {
  DeliveryTracker,
  JobProcessor,
  MessageJobProcessor,
  MessageRetryHandler,
} from "./adapters/node/index.js";
import type { KMsg } from "./k-msg.js";
import {
  type Job,
  type JobQueue,
  type JobRetryDirective,
  JobStatus,
} from "./queue/job-queue.interface.js";
import { BulkMessageSender } from "./sender/index.js";
import {
  type DeliveryReport,
  MessageEventType,
  type MessageRequest,
  MessageStatus,
} from "./types/message.types.js";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// The "should log" tests drive timer loops whose async work nothing awaits
// until that work fails. bun test fails the running test on any unhandled
// rejection (process "unhandledRejection" listeners never see it), so a pass
// shows the loop handled the failure; the tests then check that it reached
// the logger and that the loop kept running. Polling instead of sleeping a
// fixed time keeps them fast locally and stable on a loaded CI runner.
async function waitFor(
  condition: () => boolean,
  timeoutMs = 2000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!condition()) {
    if (Date.now() > deadline) {
      throw new Error(`Condition not met within ${timeoutMs}ms`);
    }
    await wait(5);
  }
}

function failedDeliveryReport(messageId: string): DeliveryReport {
  return {
    messageId,
    phoneNumber: "01012345678",
    status: MessageStatus.FAILED,
    attempts: [
      {
        attemptNumber: 1,
        attemptedAt: new Date(),
        status: MessageStatus.FAILED,
        error: { code: "NETWORK_TIMEOUT", message: "Request timeout" },
        provider: "test-provider",
      },
    ],
    metadata: { templateId: "test_template" },
  };
}

class InMemoryJobQueue<T> implements JobQueue<T> {
  private readonly jobs = new Map<string, Job<T>>();

  private makeId(): string {
    return `job_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  async enqueue(
    type: string,
    data: T,
    options: {
      priority?: number;
      delay?: number;
      maxAttempts?: number;
      metadata?: Record<string, any>;
    } = {},
  ): Promise<Job<T>> {
    const now = Date.now();
    const job: Job<T> = {
      id: this.makeId(),
      type,
      data,
      status: JobStatus.PENDING,
      priority: options.priority ?? 0,
      attempts: 0,
      maxAttempts: options.maxAttempts ?? 3,
      delay: options.delay ?? 0,
      createdAt: new Date(now),
      processAt: new Date(now + (options.delay ?? 0)),
      metadata: options.metadata ?? {},
    };
    this.jobs.set(job.id, job);
    return { ...job };
  }

  async dequeue(): Promise<Job<T> | undefined> {
    const now = Date.now();
    const candidates = Array.from(this.jobs.values())
      .filter((job) => job.status === JobStatus.PENDING)
      .filter((job) => job.processAt.getTime() <= now)
      .sort((a, b) => {
        if (a.priority !== b.priority) return b.priority - a.priority;
        if (a.processAt.getTime() !== b.processAt.getTime()) {
          return a.processAt.getTime() - b.processAt.getTime();
        }
        return a.createdAt.getTime() - b.createdAt.getTime();
      });

    const job = candidates[0];
    if (!job) return undefined;

    const next: Job<T> = { ...job, status: JobStatus.PROCESSING };
    this.jobs.set(job.id, next);
    return { ...next };
  }

  async checkpoint(jobId: string, data: T, attempt: number): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job || job.attempts !== attempt || job.status !== JobStatus.PROCESSING)
      throw new Error("Lost checkpoint");
    this.jobs.set(jobId, { ...job, data: structuredClone(data) });
  }

  async complete(jobId: string): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job) return;
    this.jobs.set(jobId, {
      ...job,
      status: JobStatus.COMPLETED,
      completedAt: new Date(),
    });
  }

  async fail(
    jobId: string,
    error: string | Error,
    retry: JobRetryDirective = { enabled: false },
  ): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job) return;
    const attempts = job.attempts + 1;
    const errorText = error instanceof Error ? error.message : error;
    if (retry.enabled && attempts < job.maxAttempts) {
      this.jobs.set(jobId, {
        ...job,
        attempts,
        status: JobStatus.PENDING,
        processAt: new Date(Date.now() + (retry.delayMs ?? 0)),
        error: errorText,
      });
      return;
    }

    this.jobs.set(jobId, {
      ...job,
      attempts,
      status: JobStatus.FAILED,
      failedAt: new Date(),
      error: errorText,
    });
  }

  async peek(): Promise<Job<T> | undefined> {
    const now = Date.now();
    const candidates = Array.from(this.jobs.values())
      .filter((job) => job.status === JobStatus.PENDING)
      .filter((job) => job.processAt.getTime() <= now)
      .sort((a, b) => {
        if (a.priority !== b.priority) return b.priority - a.priority;
        return a.processAt.getTime() - b.processAt.getTime();
      });
    const job = candidates[0];
    return job ? { ...job } : undefined;
  }

  async size(): Promise<number> {
    const now = Date.now();
    return Array.from(this.jobs.values()).filter(
      (job) =>
        job.status === JobStatus.PENDING && job.processAt.getTime() <= now,
    ).length;
  }

  async getJob(jobId: string): Promise<Job<T> | undefined> {
    const job = this.jobs.get(jobId);
    return job ? { ...job } : undefined;
  }

  async remove(jobId: string): Promise<boolean> {
    return this.jobs.delete(jobId);
  }

  async clear(): Promise<void> {
    this.jobs.clear();
  }

  async cleanupTerminal(
    statuses: JobStatus[] = [JobStatus.COMPLETED, JobStatus.FAILED],
  ): Promise<number> {
    const terminalStatuses = new Set(statuses);
    let removed = 0;

    for (const [jobId, job] of this.jobs) {
      if (!terminalStatuses.has(job.status)) {
        continue;
      }
      this.jobs.delete(jobId);
      removed++;
    }

    return removed;
  }
}

describe("JobProcessor", () => {
  test("should require explicit jobQueue injection", () => {
    expect(
      () =>
        new JobProcessor({
          concurrency: 2,
          retryDelays: [1000, 2000],
          maxRetries: 2,
          pollInterval: 500,
          enableMetrics: true,
        }),
    ).toThrow("requires an explicit jobQueue");
  });

  test("should create job processor with default options", () => {
    const processor = new JobProcessor(
      {
        concurrency: 2,
        retryDelays: [1000, 2000],
        maxRetries: 2,
        pollInterval: 500,
        enableMetrics: true,
      },
      new InMemoryJobQueue(),
    );

    expect(processor).toBeDefined();
    expect(processor.getMetrics().processed).toBe(0);
  });

  test("should add and process jobs", async () => {
    const processor = new JobProcessor(
      {
        concurrency: 1,
        retryDelays: [100],
        maxRetries: 1,
        pollInterval: 100,
        enableMetrics: true,
      },
      new InMemoryJobQueue(),
    );

    let processedData: any;
    processor.handle("test-job", async (job) => {
      processedData = job.data;
      return "success";
    });

    processor.start();

    const _jobId = await processor.add("test-job", { message: "hello" });

    // Wait for processing
    await wait(300);

    expect(processedData).toEqual({ message: "hello" });
    expect(processor.getMetrics().processed).toBe(1);

    await processor.stop();
  });

  test("should tell the queue which jobs it is still running", async () => {
    const job: Job<{ n: number }> = {
      id: "job-1",
      type: "send",
      data: { n: 1 },
      status: JobStatus.PROCESSING,
      priority: 0,
      attempts: 0,
      maxAttempts: 3,
      delay: 0,
      createdAt: new Date(),
      processAt: new Date(),
      metadata: {},
    };
    const running: string[][] = [];
    const passed: Array<ReadonlySet<string> | undefined> = [];
    let handedOut = false;
    const queue: JobQueue<{ n: number }> = {
      enqueue: async () => ({ ...job }),
      dequeue: async (options) => {
        running.push([...(options?.running ?? [])]);
        passed.push(options?.running);
        if (handedOut) return undefined;
        handedOut = true;
        return { ...job };
      },
      complete: async () => {},
      fail: async () => {},
      peek: async () => undefined,
      size: async () => 0,
      getJob: async () => ({ ...job }),
      remove: async () => true,
      clear: async () => {},
    };
    const processor = new JobProcessor(
      {
        concurrency: 2,
        retryDelays: [0],
        maxRetries: 3,
        pollInterval: 5,
        enableMetrics: false,
      },
      queue,
    );
    processor.handle("send", async () => {
      await wait(50);
      return "ok";
    });

    processor.start();
    await wait(30);
    await processor.stop();

    expect(running[0]).toEqual([]);
    expect(running.slice(1)).toContainEqual(["job-1"]);
    // Each dequeue() gets the jobs running when it was called, which the
    // processor's later changes do not alter.
    expect(passed.map((set) => [...(set ?? [])])).toEqual(running);
  });

  test("should keep a failed job running until its failure is stored", async () => {
    const job: Job<{ n: number }> = {
      id: "job-1",
      type: "send",
      data: { n: 1 },
      status: JobStatus.PROCESSING,
      priority: 0,
      attempts: 0,
      maxAttempts: 3,
      delay: 0,
      createdAt: new Date(),
      processAt: new Date(),
      metadata: {},
    };
    let storeFailure = () => {};
    const failureStored = new Promise<void>((resolve) => {
      storeFailure = resolve;
    });
    let storingFailure = false;
    const runningWhileStoring: boolean[] = [];
    let handedOut = false;
    const queue: JobQueue<{ n: number }> = {
      enqueue: async () => ({ ...job }),
      dequeue: async (options) => {
        if (storingFailure) {
          runningWhileStoring.push(options?.running?.has(job.id) ?? false);
        }
        if (handedOut) return undefined;
        handedOut = true;
        return { ...job };
      },
      complete: async () => {},
      fail: async () => {
        storingFailure = true;
        await failureStored;
        storingFailure = false;
      },
      peek: async () => undefined,
      size: async () => 0,
      getJob: async () => ({ ...job }),
      remove: async () => true,
      clear: async () => {},
    };
    const processor = new JobProcessor(
      {
        concurrency: 2,
        retryDelays: [0],
        maxRetries: 3,
        pollInterval: 5,
        enableMetrics: false,
      },
      queue,
    );
    processor.handle("send", async () => {
      throw new Error("provider down");
    });

    processor.start();
    await wait(40);
    storeFailure();
    await processor.stop();

    expect(runningWhileStoring.length).toBeGreaterThan(0);
    expect(runningWhileStoring.every(Boolean)).toBe(true);
  });

  test("should not run a job again while it is still running", async () => {
    // Ignores `running` and hands the same job out on every dequeue, as a
    // queue without that option does once its lease on a job runs out while
    // the handler is still busy with it.
    const job: Job<{ n: number }> = {
      id: "job-1",
      type: "send",
      data: { n: 1 },
      status: JobStatus.PROCESSING,
      priority: 0,
      attempts: 0,
      maxAttempts: 3,
      delay: 0,
      createdAt: new Date(),
      processAt: new Date(),
      metadata: {},
    };
    const queue: JobQueue<{ n: number }> = {
      enqueue: async () => ({ ...job }),
      dequeue: async () => ({ ...job }),
      complete: async () => {},
      fail: async () => {},
      peek: async () => undefined,
      size: async () => 1,
      getJob: async () => ({ ...job }),
      remove: async () => true,
      clear: async () => {},
    };
    const processor = new JobProcessor(
      {
        concurrency: 2,
        retryDelays: [0],
        maxRetries: 3,
        pollInterval: 5,
        enableMetrics: false,
      },
      queue,
    );
    let runs = 0;
    processor.handle("send", async () => {
      runs += 1;
      await wait(100);
      return "ok";
    });

    processor.start();
    await wait(60);

    expect(runs).toBe(1);
    await processor.stop();
  });

  test("should fail missing handlers without leaving processing slots stuck", async () => {
    const processor = new JobProcessor(
      {
        concurrency: 1,
        retryDelays: [100],
        maxRetries: 1,
        pollInterval: 20,
        enableMetrics: true,
      },
      new InMemoryJobQueue(),
    );

    processor.start();

    const jobId = await processor.add("missing-handler", { message: "hello" });

    await wait(100);

    const job = await processor.getJob(jobId);
    expect(job?.status).toBe(JobStatus.FAILED);
    expect(processor.getMetrics().failed).toBe(1);

    const stopResult = await Promise.race([
      processor.stop().then(() => "stopped"),
      wait(300).then(() => "timed-out"),
    ]);

    expect(stopResult).toBe("stopped");
  });

  test("should retry failed jobs", async () => {
    const processor = new JobProcessor(
      {
        concurrency: 1,
        retryDelays: [50, 100],
        maxRetries: 2,
        pollInterval: 50,
        enableMetrics: true,
      },
      new InMemoryJobQueue(),
    );

    let attempts = 0;
    processor.handle("failing-job", async (_job) => {
      attempts++;
      if (attempts < 2) {
        throw new Error("Temporary failure");
      }
      return "success";
    });

    processor.start();

    await processor.add("failing-job", { test: true });

    // Wait for retries
    await wait(500);

    expect(attempts).toBe(2);
    expect(processor.getMetrics().retried).toBe(1);

    await processor.stop();
  });

  test("should apply configured retry delays before reprocessing", async () => {
    const processor = new JobProcessor(
      {
        concurrency: 1,
        retryDelays: [80, 160],
        maxRetries: 3,
        pollInterval: 10,
        enableMetrics: true,
      },
      new InMemoryJobQueue(),
    );

    const attemptTimes: number[] = [];
    processor.handle("delayed-retry-job", async () => {
      attemptTimes.push(Date.now());
      if (attemptTimes.length < 3) {
        throw new Error("retry me");
      }
      return "ok";
    });

    processor.start();
    await processor.add("delayed-retry-job", { value: true });

    await wait(500);

    expect(attemptTimes).toHaveLength(3);
    expect(attemptTimes[1]! - attemptTimes[0]!).toBeGreaterThanOrEqual(60);
    expect(attemptTimes[2]! - attemptTimes[1]!).toBeGreaterThanOrEqual(120);

    await processor.stop();
  });

  test("should keep queue size metrics in sync for queued jobs", async () => {
    const processor = new JobProcessor(
      {
        concurrency: 1,
        retryDelays: [100],
        maxRetries: 1,
        pollInterval: 100,
        enableMetrics: true,
      },
      new InMemoryJobQueue(),
    );

    const jobId = await processor.add("queued-only", { message: "hello" });
    expect(processor.getMetrics().queueSize).toBe(1);

    const removed = await processor.removeJob(jobId);
    expect(removed).toBe(true);
    expect(processor.getMetrics().queueSize).toBe(0);
  });

  test("should cleanup only terminal jobs", async () => {
    const queue = new InMemoryJobQueue<{ keep?: boolean }>();
    const processor = new JobProcessor(
      {
        concurrency: 1,
        retryDelays: [100],
        maxRetries: 1,
        pollInterval: 20,
        enableMetrics: true,
      },
      queue,
    );

    processor.handle("complete-job", async () => "done");
    processor.start();

    const completedJobId = await processor.add("complete-job", {});
    const delayedJobId = await processor.add(
      "complete-job",
      { keep: true },
      { delay: 1000 },
    );

    await wait(120);

    expect((await processor.getJob(completedJobId))?.status).toBe(
      JobStatus.COMPLETED,
    );
    expect((await processor.getJob(delayedJobId))?.status).toBe(
      JobStatus.PENDING,
    );

    const removed = await processor.cleanup();

    expect(removed).toBe(1);
    expect(await processor.getJob(completedJobId)).toBeUndefined();
    expect((await processor.getJob(delayedJobId))?.status).toBe(
      JobStatus.PENDING,
    );

    await processor.stop();
  });

  test("should log a rejected poll and keep polling", async () => {
    class OfflineJobQueue extends InMemoryJobQueue<unknown> {
      dequeueCalls = 0;

      override async dequeue(): Promise<Job<unknown> | undefined> {
        this.dequeueCalls++;
        throw new Error("queue offline");
      }
    }

    const queue = new OfflineJobQueue();
    const processor = new JobProcessor(
      {
        concurrency: 1,
        retryDelays: [],
        maxRetries: 1,
        pollInterval: 10,
        enableMetrics: true,
      },
      queue,
    );
    const loggerError = spyOn(logger, "error").mockImplementation(() => {});

    try {
      processor.start();
      await waitFor(() => queue.dequeueCalls >= 3);

      // Every failed poll was logged, and each one scheduled the next.
      expect(loggerError).toHaveBeenCalledTimes(queue.dequeueCalls);
      expect(loggerError.mock.calls[0]?.[2]?.message).toBe("queue offline");
    } finally {
      await processor.stop();
      loggerError.mockRestore();
    }
  });

  test("should log a job whose outcome cannot be stored and free its slot", async () => {
    class ReadOnlyJobQueue extends InMemoryJobQueue<unknown> {
      override async complete(): Promise<void> {
        throw new Error("queue is read-only");
      }

      override async fail(): Promise<void> {
        throw new Error("queue is read-only");
      }
    }

    const processor = new JobProcessor(
      {
        concurrency: 1,
        retryDelays: [],
        maxRetries: 1,
        pollInterval: 10,
        enableMetrics: true,
      },
      new ReadOnlyJobQueue(),
    );
    processor.handle("store-result", async () => "done");
    const loggerError = spyOn(logger, "error").mockImplementation(() => {});

    try {
      processor.start();
      const jobId = await processor.add("store-result", {});
      await waitFor(() => loggerError.mock.calls.length > 0);

      const stopResult = await Promise.race([
        processor.stop().then(() => "stopped"),
        wait(300).then(() => "timed-out"),
      ]);

      expect(stopResult).toBe("stopped");
      expect(loggerError).toHaveBeenCalledTimes(1);
      expect(loggerError.mock.calls[0]?.[1]).toMatchObject({ jobId });
      expect(loggerError.mock.calls[0]?.[2]?.message).toBe(
        "queue is read-only",
      );
    } finally {
      loggerError.mockRestore();
    }
  });
});

describe("MessageJobProcessor", () => {
  const mockProvider = {
    id: "test-provider",
    name: "Test Provider",
    send: async () => ({
      isSuccess: true,
      value: {
        messageId: "test-msg-id",
        status: "SENT",
        provider: "test-provider",
      },
    }),
  } as any;

  test("should process message requests", async () => {
    const processor = new MessageJobProcessor(
      mockProvider,
      {
        concurrency: 1,
        pollInterval: 100,
      },
      new InMemoryJobQueue(),
    );

    const messageRequest: MessageRequest = {
      templateId: "test_template",
      recipients: [
        { phoneNumber: "01012345678" },
        { phoneNumber: "01087654321" },
      ],
      variables: { name: "Test User" },
    };

    processor.start();

    const jobId = await processor.queueMessage(messageRequest);

    // Wait for processing
    await wait(300);

    expect(jobId).toBeDefined();
    expect(processor.getMetrics().processed).toBe(1);

    await processor.stop();
  });

  test("should handle scheduled messages", async () => {
    const processor = new MessageJobProcessor(
      mockProvider,
      {
        concurrency: 1,
        pollInterval: 100,
      },
      new InMemoryJobQueue(),
    );

    const messageRequest: MessageRequest = {
      templateId: "scheduled_template",
      recipients: [{ phoneNumber: "01012345678" }],
      variables: { name: "Test User" },
    };

    const scheduledAt = new Date(Date.now() + 100); // 100ms in future

    processor.start();

    const jobId = await processor.scheduleMessage(messageRequest, scheduledAt);

    // Wait for scheduled processing
    await wait(300);

    expect(jobId).toBeDefined();

    await processor.stop();
  });
});

describe("MessageRetryHandler", () => {
  test("should add messages for retry", async () => {
    const retryHandler = new MessageRetryHandler({
      policy: {
        maxAttempts: 3,
        backoffMultiplier: 2,
        initialDelay: 100,
        maxDelay: 1000,
        jitter: false,
        retryableStatuses: [MessageStatus.FAILED],
        retryableErrorCodes: ["NETWORK_TIMEOUT"],
      },
      checkInterval: 50,
      maxQueueSize: 100,
      execute: async () => ({ ok: true }),
    });

    const deliveryReport: DeliveryReport = {
      messageId: "msg_001",
      phoneNumber: "01012345678",
      status: MessageStatus.FAILED,
      attempts: [
        {
          attemptNumber: 1,
          attemptedAt: new Date(),
          status: MessageStatus.FAILED,
          error: { code: "NETWORK_TIMEOUT", message: "Request timeout" },
          provider: "test-provider",
        },
      ],
      metadata: { templateId: "test_template" },
    };

    const added = await retryHandler.addForRetry(deliveryReport);
    expect(added).toBe(true);

    const status = retryHandler.getRetryStatus("msg_001");
    expect(status).toBeDefined();
    expect(status?.messageId).toBe("msg_001");
  });

  test("should not retry non-retryable errors", async () => {
    const retryHandler = new MessageRetryHandler({
      policy: {
        maxAttempts: 3,
        backoffMultiplier: 2,
        initialDelay: 100,
        maxDelay: 1000,
        jitter: false,
        retryableStatuses: [MessageStatus.FAILED],
        retryableErrorCodes: ["NETWORK_TIMEOUT"],
      },
      checkInterval: 100,
      maxQueueSize: 100,
      execute: async () => ({ ok: true }),
    });

    const deliveryReport: DeliveryReport = {
      messageId: "msg_002",
      phoneNumber: "01012345678",
      status: MessageStatus.FAILED,
      attempts: [
        {
          attemptNumber: 1,
          attemptedAt: new Date(),
          status: MessageStatus.FAILED,
          error: {
            code: "INVALID_PHONE_NUMBER",
            message: "Invalid phone number",
          },
          provider: "test-provider",
        },
      ],
      metadata: { templateId: "test_template" },
    };

    const added = await retryHandler.addForRetry(deliveryReport);
    expect(added).toBe(false);
  });

  test("should mark retry items as succeeded when execute callback succeeds", async () => {
    const executions: string[] = [];
    const retryHandler = new MessageRetryHandler({
      policy: {
        maxAttempts: 3,
        backoffMultiplier: 2,
        initialDelay: 20,
        maxDelay: 1000,
        jitter: false,
        retryableStatuses: [MessageStatus.FAILED],
        retryableErrorCodes: ["NETWORK_TIMEOUT"],
      },
      checkInterval: 10,
      maxQueueSize: 100,
      execute: async (attempt) => {
        executions.push(attempt.messageId);
        return { delivered: true };
      },
    });

    retryHandler.start();

    await retryHandler.addForRetry({
      messageId: "msg_003",
      phoneNumber: "01012345678",
      status: MessageStatus.FAILED,
      attempts: [
        {
          attemptNumber: 1,
          attemptedAt: new Date(),
          status: MessageStatus.FAILED,
          error: { code: "NETWORK_TIMEOUT", message: "Request timeout" },
          provider: "test-provider",
        },
      ],
      metadata: { templateId: "test_template" },
    });

    await wait(120);

    const status = retryHandler.getRetryStatus("msg_003");
    expect(executions).toEqual(["msg_003"]);
    expect(status?.status).toBe("succeeded");

    await retryHandler.stop();
  });

  test("should stop retrying immediately when shouldRetryError returns false", async () => {
    const callbacks: string[] = [];
    const retryHandler = new MessageRetryHandler({
      policy: {
        maxAttempts: 4,
        backoffMultiplier: 2,
        initialDelay: 20,
        maxDelay: 1000,
        jitter: false,
        retryableStatuses: [MessageStatus.FAILED],
        retryableErrorCodes: ["NETWORK_TIMEOUT"],
      },
      checkInterval: 10,
      maxQueueSize: 100,
      execute: async () => {
        throw new Error("permanent failure");
      },
      shouldRetryError: () => false,
      onRetryFailed: async () => {
        callbacks.push("failed");
      },
      onRetryExhausted: async () => {
        callbacks.push("exhausted");
      },
    });

    retryHandler.start();

    await retryHandler.addForRetry({
      messageId: "msg_004",
      phoneNumber: "01012345678",
      status: MessageStatus.FAILED,
      attempts: [
        {
          attemptNumber: 1,
          attemptedAt: new Date(),
          status: MessageStatus.FAILED,
          error: { code: "NETWORK_TIMEOUT", message: "Request timeout" },
          provider: "test-provider",
        },
      ],
      metadata: { templateId: "test_template" },
    });

    await wait(120);

    const status = retryHandler.getRetryStatus("msg_004");
    expect(status?.status).toBe("exhausted");
    expect(status?.attempts).toHaveLength(1);
    expect(callbacks).toEqual(["failed", "exhausted"]);

    await retryHandler.stop();
  });

  test("should log a rejected onRetryFailed callback and keep checking", async () => {
    const retryHandler = new MessageRetryHandler({
      policy: {
        maxAttempts: 2,
        backoffMultiplier: 2,
        initialDelay: 10,
        maxDelay: 1000,
        jitter: false,
        retryableStatuses: [MessageStatus.FAILED],
        retryableErrorCodes: ["NETWORK_TIMEOUT"],
      },
      checkInterval: 10,
      maxQueueSize: 100,
      execute: async (attempt) => {
        if (attempt.messageId === "msg_down") {
          throw new Error("provider down");
        }
        return { delivered: true };
      },
      onRetryFailed: async () => {
        throw new Error("audit store down");
      },
    });
    const loggerError = spyOn(logger, "error").mockImplementation(() => {});

    try {
      retryHandler.start();
      await retryHandler.addForRetry(failedDeliveryReport("msg_down"));
      await waitFor(() => loggerError.mock.calls.length > 0);
      await retryHandler.addForRetry(failedDeliveryReport("msg_up"));
      await waitFor(
        () => retryHandler.getRetryStatus("msg_up")?.status === "succeeded",
      );

      expect(retryHandler.getRetryStatus("msg_down")?.status).toBe("exhausted");
      expect(loggerError).toHaveBeenCalledTimes(1);
      expect(loggerError.mock.calls[0]?.[2]?.message).toBe("audit store down");
    } finally {
      await retryHandler.stop();
      loggerError.mockRestore();
    }
  });
});

describe("DeliveryTracker", () => {
  test("should track message delivery", async () => {
    const tracker = new DeliveryTracker({
      trackingInterval: 100,
      maxTrackingDuration: 60000,
      batchSize: 10,
      enableWebhooks: false,
      webhookRetries: 3,
      webhookTimeout: 5000,
      persistence: { enabled: false, retentionDays: 7 },
    });

    await tracker.trackMessage(
      "msg_003",
      "01012345678",
      "test_template",
      "test-provider",
    );

    const report = tracker.getDeliveryReport("msg_003");
    expect(report).toBeDefined();
    expect(report?.messageId).toBe("msg_003");
    expect(report?.status).toBe(MessageStatus.QUEUED);

    // Update status
    const updated = await tracker.updateStatus("msg_003", MessageStatus.SENT);
    expect(updated).toBe(true);

    const updatedReport = tracker.getDeliveryReport("msg_003");
    expect(updatedReport?.status).toBe(MessageStatus.SENT);
  });

  test("should get messages by status", async () => {
    const tracker = new DeliveryTracker({
      trackingInterval: 100,
      maxTrackingDuration: 60000,
      batchSize: 10,
      enableWebhooks: false,
      webhookRetries: 3,
      webhookTimeout: 5000,
      persistence: { enabled: false, retentionDays: 7 },
    });

    await tracker.trackMessage(
      "msg_004",
      "01012345678",
      "test_template",
      "test-provider",
    );
    await tracker.trackMessage(
      "msg_005",
      "01087654321",
      "test_template",
      "test-provider",
    );

    await tracker.updateStatus("msg_004", MessageStatus.SENT);
    await tracker.updateStatus("msg_005", MessageStatus.FAILED);

    const sentMessages = tracker.getMessagesByStatus(MessageStatus.SENT);
    const failedMessages = tracker.getMessagesByStatus(MessageStatus.FAILED);

    expect(sentMessages.length).toBe(1);
    expect(failedMessages.length).toBe(1);
    expect(sentMessages[0].messageId).toBe("msg_004");
    expect(failedMessages[0].messageId).toBe("msg_005");
  });

  test("should generate delivery statistics", async () => {
    const tracker = new DeliveryTracker({
      trackingInterval: 100,
      maxTrackingDuration: 60000,
      batchSize: 10,
      enableWebhooks: false,
      webhookRetries: 3,
      webhookTimeout: 5000,
      persistence: { enabled: false, retentionDays: 7 },
    });

    // Track multiple messages
    for (let i = 0; i < 10; i++) {
      await tracker.trackMessage(
        `msg_${i}`,
        "01012345678",
        "test_template",
        "test-provider",
      );

      if (i < 7) {
        await tracker.updateStatus(`msg_${i}`, MessageStatus.DELIVERED);
      } else {
        await tracker.updateStatus(`msg_${i}`, MessageStatus.FAILED);
      }
    }

    const stats = tracker.getStats();
    expect(stats.totalMessages).toBe(10);
    expect(stats.byStatus[MessageStatus.DELIVERED]).toBe(7);
    expect(stats.byStatus[MessageStatus.FAILED]).toBe(3);
    expect(stats.deliveryRate).toBe(70);
    expect(stats.failureRate).toBe(30);
  });

  test("should log a throwing webhook:failed listener and keep delivering", async () => {
    const tracker = new DeliveryTracker({
      trackingInterval: 10,
      maxTrackingDuration: 60000,
      batchSize: 10,
      enableWebhooks: true,
      webhookRetries: 0,
      webhookTimeout: 1000,
      persistence: { enabled: false, retentionDays: 7 },
    });
    tracker.on("webhook:failed", () => {
      throw new Error("alerting down");
    });
    // Bun's `typeof fetch` also declares `preconnect`, which this stub never
    // uses.
    const fetchSpy = spyOn(globalThis, "fetch").mockImplementation(
      (async () => {
        throw new Error("network unreachable");
      }) as unknown as typeof fetch,
    );
    const loggerError = spyOn(logger, "error").mockImplementation(() => {});

    try {
      tracker.start();
      await tracker.trackMessage(
        "msg_hook",
        "01012345678",
        "test_template",
        "test-provider",
        {
          webhooks: [
            {
              url: "https://hooks.example.test/delivery",
              events: [
                MessageEventType.MESSAGE_QUEUED,
                MessageEventType.MESSAGE_SENT,
              ],
              timeout: 1000,
              retries: 0,
            },
          ],
        },
      );
      await waitFor(() => loggerError.mock.calls.length === 1);
      // The next event goes out on a later tick, after the first delivery's
      // failure was logged.
      await tracker.updateStatus("msg_hook", MessageStatus.SENT);
      await waitFor(() => loggerError.mock.calls.length === 2);

      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(loggerError.mock.calls[0]?.[1]).toMatchObject({
        eventType: MessageEventType.MESSAGE_QUEUED,
      });
      expect(loggerError.mock.calls[0]?.[2]?.message).toBe("alerting down");
    } finally {
      tracker.stop();
      fetchSpy.mockRestore();
      loggerError.mockRestore();
    }
  });
});

describe("BulkMessageSender", () => {
  const sentKMsg = {
    send: async (inputs: SendInput[]) => ({
      total: inputs.length,
      results: inputs.map((input) =>
        ok({
          messageId: `msg_${input.to}`,
          providerId: "mock",
          status: "SENT" as const,
          type: input.type,
          to: input.to,
        }),
      ),
    }),
  } as unknown as KMsg;

  test("should log a failed batch loop and finish the job", async () => {
    const sender = new BulkMessageSender(sentKMsg);
    // The pause between batches is the loop's only step outside the
    // per-batch error handling, so failing it fails the loop itself.
    Object.assign(sender, {
      delay: async () => {
        throw new Error("timer unavailable");
      },
    });
    const loggerError = spyOn(logger, "error").mockImplementation(() => {});

    try {
      const result = await sender.sendBulk({
        templateId: "test_template",
        recipients: [
          { phoneNumber: "01011112222", variables: {} },
          { phoneNumber: "01033334444", variables: {} },
        ],
        options: { batchSize: 1, batchDelay: 1 },
      });
      await waitFor(() => loggerError.mock.calls.length > 0);

      expect(loggerError).toHaveBeenCalledTimes(1);
      expect(loggerError.mock.calls[0]?.[1]).toMatchObject({
        bulkRequestId: result.requestId,
      });
      expect(loggerError.mock.calls[0]?.[2]?.message).toBe("timer unavailable");
      const status = await sender.getBulkStatus(result.requestId);
      expect(status?.batches).toHaveLength(1);
      expect(status?.completedAt).toBeInstanceOf(Date);
    } finally {
      loggerError.mockRestore();
    }
  });
});

describe("TemplatePersonalizer", () => {
  test("should replace simple variables", () => {
    const replacer = new TemplatePersonalizer();

    const content = "안녕하세요, #{name}님! 인증코드는 #{code}입니다.";
    const variables = { name: "홍길동", code: "123456" };

    const result = replacer.replace(content, variables);

    expect(result.content).toBe(
      "안녕하세요, 홍길동님! 인증코드는 123456입니다.",
    );
    expect(result.variables.length).toBe(2);
    expect(result.missingVariables.length).toBe(0);
    expect(result.errors.length).toBe(0);
  });

  test("should handle missing variables", () => {
    const replacer = new TemplatePersonalizer({ allowUndefined: false });

    const content = "안녕하세요, #{name}님! 인증코드는 #{code}입니다.";
    const variables = { name: "홍길동" }; // Missing 'code'

    const result = replacer.replace(content, variables);

    expect(result.content).toBe("안녕하세요, 홍길동님! 인증코드는 입니다.");
    expect(result.missingVariables).toContain("code");
    expect(result.errors.length).toBe(1);
  });

  test("should format values", () => {
    const replacer = new TemplatePersonalizer({ enableFormatting: true });

    const content = "#{name|upper}, 금액: #{amount|currency}";
    const variables = { name: "john doe", amount: 50000 };

    const result = replacer.replace(content, variables);

    expect(result.content).toContain("JOHN DOE");
    expect(result.content).toContain("₩50,000");
  });

  test("should replace variables with VariableMap-compatible values", () => {
    const replacer = new TemplatePersonalizer();

    const content = "#{userName}님, #{orderTotal}원";
    const variables = {
      userName: "김철수",
      orderTotal: 25000,
    };

    const result = replacer.replace(content, variables);

    expect(result.content).toBe("김철수님, 25000원");
  });

  test("should extract variables from content", () => {
    const replacer = new TemplatePersonalizer();

    const content = "#{name}님께서 #{product}를 #{quantity}개 주문하셨습니다.";
    const variables = replacer.extractVariables(content);

    expect(variables).toEqual(["name", "product", "quantity"]);
  });

  test("should validate content", () => {
    const replacer = new TemplatePersonalizer();

    const content = "#{name}님, #{code}";
    const validVariables = { name: "홍길동", code: "123456" };
    const invalidVariables = { name: "홍길동" };

    const validResult = replacer.validate(content, validVariables);
    const invalidResult = replacer.validate(content, invalidVariables);

    expect(validResult.isValid).toBe(true);
    expect(validResult.missingVariables.length).toBe(0);

    expect(invalidResult.isValid).toBe(false);
    expect(invalidResult.missingVariables).toContain("code");
  });
});

describe("TemplateVariableUtils", () => {
  test("should provide utility functions", () => {
    const content = "#{name}님, 인증코드: #{code}";
    const variables = { name: "홍길동", code: "123456" };

    const extractedVars = TemplateVariableUtils.extractVariables(content);
    expect(extractedVars).toEqual(["name", "code"]);

    const replaced = TemplateVariableUtils.replace(content, variables);
    expect(replaced).toBe("홍길동님, 인증코드: 123456");

    const isValid = TemplateVariableUtils.validate(content, variables);
    expect(isValid).toBe(true);
  });

  test("should personalize content for multiple recipients", () => {
    const content = "안녕하세요, #{name}님! 코드: #{code}";
    const recipients = [
      {
        phoneNumber: "01012345678",
        variables: { name: "홍길동", code: "111111" },
      },
      {
        phoneNumber: "01087654321",
        variables: { name: "김철수", code: "222222" },
      },
    ];

    const personalized = TemplateVariableUtils.personalize(content, recipients);

    expect(personalized.length).toBe(2);
    expect(personalized[0].content).toBe("안녕하세요, 홍길동님! 코드: 111111");
    expect(personalized[1].content).toBe("안녕하세요, 김철수님! 코드: 222222");
  });
});

describe("Integration Tests", () => {
  const mockProvider = {
    id: "test-provider",
    name: "Test Provider",
    send: async () => ({
      isSuccess: true,
      value: {
        messageId: "test-msg-id",
        status: "SENT",
        provider: "test-provider",
      },
    }),
  } as any;

  test("should work together in realistic scenario", async () => {
    // Create components
    const processor = new MessageJobProcessor(
      mockProvider,
      {
        concurrency: 1,
        pollInterval: 100,
      },
      new InMemoryJobQueue(),
    );
    const tracker = new DeliveryTracker({
      trackingInterval: 100,
      maxTrackingDuration: 60000,
      batchSize: 10,
      enableWebhooks: false,
      webhookRetries: 3,
      webhookTimeout: 5000,
      persistence: { enabled: false, retentionDays: 7 },
    });

    // Message request with variables
    const messageRequest: MessageRequest = {
      templateId: "welcome_template",
      recipients: [
        { phoneNumber: "01012345678", variables: { name: "홍길동" } },
        { phoneNumber: "01087654321", variables: { name: "김철수" } },
      ],
      variables: { service: "K-Message" },
    };

    // Start processing
    processor.start();
    tracker.start();

    // Queue message
    const _jobId = await processor.queueMessage(messageRequest);

    // Track messages
    await tracker.trackMessage(
      "msg_001",
      "01012345678",
      "welcome_template",
      "test-provider",
    );
    await tracker.trackMessage(
      "msg_002",
      "01087654321",
      "welcome_template",
      "test-provider",
    );

    // Wait for processing
    await new Promise((resolve) => setTimeout(resolve, 300));

    // Update delivery status
    await tracker.updateStatus("msg_001", MessageStatus.SENT);
    await tracker.updateStatus("msg_002", MessageStatus.DELIVERED);

    // Check results
    const stats = tracker.getStats();
    expect(stats.totalMessages).toBe(2);
    expect(stats.byStatus[MessageStatus.SENT]).toBe(1);
    expect(stats.byStatus[MessageStatus.DELIVERED]).toBe(1);

    // Personalize content
    const template =
      "안녕하세요, #{name}님! #{service}에 오신 것을 환영합니다.";
    const personalized = TemplateVariableUtils.personalize(template, [
      {
        phoneNumber: "01012345678",
        variables: { name: "홍길동", service: "K-Message" },
      },
      {
        phoneNumber: "01087654321",
        variables: { name: "김철수", service: "K-Message" },
      },
    ]);

    expect(personalized[0].content).toBe(
      "안녕하세요, 홍길동님! K-Message에 오신 것을 환영합니다.",
    );
    expect(personalized[1].content).toBe(
      "안녕하세요, 김철수님! K-Message에 오신 것을 환영합니다.",
    );

    // Cleanup
    await processor.stop();
    tracker.stop();
  });
});
