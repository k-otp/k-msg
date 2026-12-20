/**
 * Tests for error recovery and retry patterns
 */

import { describe, expect, test } from "bun:test";
import { KMsgError, KMsgErrorCode } from "./errors.js";
import {
  BulkOperationHandler,
  CircuitBreaker,
  RateLimiter,
  RetryHandler,
} from "./resilience/index.js";

describe("RetryHandler", () => {
  test("should retry failed operations", async () => {
    let attempts = 0;
    const failingFunction = async () => {
      attempts++;
      if (attempts < 3) {
        throw new Error("Temporary failure");
      }
      return "success";
    };

    const result = await RetryHandler.execute(failingFunction, {
      maxAttempts: 5,
      initialDelay: 10,
      retryCondition: () => true,
    });

    expect(result).toBe("success");
    expect(attempts).toBe(3);
  });

  test("should not retry non-retryable errors", async () => {
    let attempts = 0;
    const failingFunction = async () => {
      attempts++;
      throw new KMsgError(
        KMsgErrorCode.INVALID_REQUEST,
        "Non-retryable error",
        { retryable: false },
      );
    };

    await expect(
      RetryHandler.execute(failingFunction, { maxAttempts: 3 }),
    ).rejects.toThrow("Non-retryable error");

    expect(attempts).toBe(1);
  });

  test("should respect max attempts", async () => {
    let attempts = 0;
    const alwaysFailingFunction = async () => {
      attempts++;
      throw new Error("Always fails");
    };

    await expect(
      RetryHandler.execute(alwaysFailingFunction, {
        maxAttempts: 3,
        initialDelay: 10,
        retryCondition: () => true,
      }),
    ).rejects.toThrow("Always fails");

    expect(attempts).toBe(3);
  });

  test("should call onRetry callback", async () => {
    const retryCallbacks: number[] = [];
    let attempts = 0;

    const failingFunction = async () => {
      attempts++;
      if (attempts < 3) {
        throw new Error("Retry me");
      }
      return "success";
    };

    await RetryHandler.execute(failingFunction, {
      maxAttempts: 3,
      initialDelay: 10,
      onRetry: (_error, attempt) => {
        retryCallbacks.push(attempt);
      },
      retryCondition: () => true,
    });

    expect(retryCallbacks).toEqual([1, 2]);
  });

  test("should create retryable function wrapper", async () => {
    let attempts = 0;
    const originalFunction = async (value: string) => {
      attempts++;
      if (attempts < 2) {
        throw new Error("Retry me");
      }
      return `processed: ${value}`;
    };

    const retryableFunction = RetryHandler.createRetryableFunction(
      originalFunction,
      { maxAttempts: 3, initialDelay: 10, retryCondition: () => true },
    );

    const result = await retryableFunction("test");
    expect(result).toBe("processed: test");
    expect(attempts).toBe(2);
  });
});

describe("CircuitBreaker", () => {
  test("should open circuit after failure threshold", async () => {
    const circuitBreaker = new CircuitBreaker({
      failureThreshold: 3,
      timeout: 1000,
      resetTimeout: 5000,
    });

    const failingOperation = async () => {
      throw new Error("Service failure");
    };

    // Fail 3 times to open circuit
    for (let i = 0; i < 3; i++) {
      await expect(circuitBreaker.execute(failingOperation)).rejects.toThrow(
        "Service failure",
      );
    }

    expect(circuitBreaker.getState()).toBe("OPEN");
    expect(circuitBreaker.getFailureCount()).toBe(3);

    // Next call should fail immediately with circuit breaker error
    await expect(circuitBreaker.execute(failingOperation)).rejects.toThrow(
      "Circuit breaker is OPEN",
    );
  });

  test("should transition to half-open after reset timeout", async () => {
    const circuitBreaker = new CircuitBreaker({
      failureThreshold: 2,
      timeout: 1000,
      resetTimeout: 100, // Short timeout for testing
    });

    const failingOperation = async () => {
      throw new Error("Service failure");
    };

    // Open the circuit
    await expect(circuitBreaker.execute(failingOperation)).rejects.toThrow();
    await expect(circuitBreaker.execute(failingOperation)).rejects.toThrow();

    expect(circuitBreaker.getState()).toBe("OPEN");

    // Wait for reset timeout
    await new Promise((resolve) => setTimeout(resolve, 150));

    // Next call should transition to HALF_OPEN
    await expect(circuitBreaker.execute(failingOperation)).rejects.toThrow(
      "Service failure",
    );
    // State check needs to be done before the failure is recorded
  });

  test("should close circuit on successful operation in half-open state", async () => {
    const circuitBreaker = new CircuitBreaker({
      failureThreshold: 2,
      timeout: 1000,
      resetTimeout: 100,
    });

    let shouldFail = true;
    const conditionalOperation = async () => {
      if (shouldFail) {
        throw new Error("Service failure");
      }
      return "success";
    };

    // Open the circuit
    await expect(
      circuitBreaker.execute(conditionalOperation),
    ).rejects.toThrow();
    await expect(
      circuitBreaker.execute(conditionalOperation),
    ).rejects.toThrow();

    // Wait for reset timeout
    await new Promise((resolve) => setTimeout(resolve, 150));

    // Make operation succeed
    shouldFail = false;
    const result = await circuitBreaker.execute(conditionalOperation);

    expect(result).toBe("success");
    expect(circuitBreaker.getState()).toBe("CLOSED");
  });

  test("should handle timeout", async () => {
    const circuitBreaker = new CircuitBreaker({
      failureThreshold: 3,
      timeout: 50,
      resetTimeout: 1000,
    });

    const slowOperation = async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));
      return "too slow";
    };

    await expect(circuitBreaker.execute(slowOperation)).rejects.toThrow(
      "Circuit breaker timeout",
    );
  });

  test("counts only consecutive failures toward the threshold", async () => {
    const circuitBreaker = new CircuitBreaker({
      failureThreshold: 3,
      timeout: 1000,
      resetTimeout: 5000,
    });
    const fail = async () => {
      throw new Error("Service failure");
    };

    for (let round = 0; round < 3; round++) {
      await expect(circuitBreaker.execute(fail)).rejects.toThrow();
      await expect(circuitBreaker.execute(fail)).rejects.toThrow();
      await circuitBreaker.execute(async () => "ok");
    }

    expect(circuitBreaker.getState()).toBe("CLOSED");
    expect(circuitBreaker.getFailureCount()).toBe(0);
  });

  test("admits a single trial call while half-open", async () => {
    let opened = 0;
    const circuitBreaker = new CircuitBreaker({
      failureThreshold: 1,
      timeout: 1000,
      resetTimeout: 20,
      onOpen: () => {
        opened++;
      },
    });
    await expect(
      circuitBreaker.execute(async () => {
        throw new Error("Service failure");
      }),
    ).rejects.toThrow();
    await new Promise((resolve) => setTimeout(resolve, 40));

    let finishTrial: (value: string) => void = () => {};
    const trial = circuitBreaker.execute(
      () =>
        new Promise<string>((resolve) => {
          finishTrial = resolve;
        }),
    );
    let concurrentCalls = 0;
    await expect(
      circuitBreaker.execute(async () => {
        concurrentCalls++;
        return "concurrent";
      }),
    ).rejects.toThrow("trial call is in flight");
    expect(concurrentCalls).toBe(0);

    finishTrial("recovered");
    expect(await trial).toBe("recovered");
    expect(circuitBreaker.getState()).toBe("CLOSED");
    expect(await circuitBreaker.execute(async () => "next")).toBe("next");
    expect(opened).toBe(1);
  });

  test("reset releases the half-open trial slot to the next trial only", async () => {
    const circuitBreaker = new CircuitBreaker({
      failureThreshold: 1,
      timeout: 1000,
      resetTimeout: 10,
    });
    const openCircuit = async () => {
      await expect(
        circuitBreaker.execute(async () => {
          throw new Error("Service failure");
        }),
      ).rejects.toThrow();
      await new Promise((resolve) => setTimeout(resolve, 20));
    };
    const startTrial = () => {
      let settle: (error?: Error) => void = () => {};
      const promise = circuitBreaker.execute(
        () =>
          new Promise<void>((resolve, reject) => {
            settle = (error) => (error ? reject(error) : resolve());
          }),
      );
      return { promise, settle: (error?: Error) => settle(error) };
    };

    await openCircuit();
    const staleTrial = startTrial();
    circuitBreaker.reset();
    await openCircuit();
    // reset() freed the slot, so the reopened circuit admits a new trial.
    const trial = startTrial();

    // The stale trial fails late and reopens the circuit, but settling it must
    // not free the slot the current trial still holds.
    staleTrial.settle(new Error("late failure"));
    await expect(staleTrial.promise).rejects.toThrow("late failure");
    await new Promise((resolve) => setTimeout(resolve, 20));
    await expect(circuitBreaker.execute(async () => "extra")).rejects.toThrow(
      "trial call is in flight",
    );

    trial.settle();
    await trial.promise;
    expect(circuitBreaker.getState()).toBe("CLOSED");
  });

  test("reports an opening once when in-flight calls fail late", async () => {
    let opened = 0;
    const circuitBreaker = new CircuitBreaker({
      failureThreshold: 1,
      timeout: 1000,
      resetTimeout: 5000,
      onOpen: () => {
        opened++;
      },
    });
    const failLater = async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      throw new Error("Service failure");
    };

    const results = await Promise.allSettled([
      circuitBreaker.execute(failLater),
      circuitBreaker.execute(failLater),
      circuitBreaker.execute(failLater),
    ]);

    expect(results.every((result) => result.status === "rejected")).toBe(true);
    expect(circuitBreaker.getState()).toBe("OPEN");
    expect(opened).toBe(1);
  });

  test("clears its timeout timer once the operation settles", async () => {
    const circuitBreaker = new CircuitBreaker({
      failureThreshold: 3,
      timeout: 60_000,
      resetTimeout: 5000,
    });
    const originalClearTimeout = globalThis.clearTimeout;
    const cleared: unknown[] = [];
    globalThis.clearTimeout = ((id?: Parameters<typeof clearTimeout>[0]) => {
      cleared.push(id);
      originalClearTimeout(id);
    }) as typeof clearTimeout;

    try {
      await circuitBreaker.execute(async () => "ok");
      await expect(
        circuitBreaker.execute(async () => {
          throw new Error("Service failure");
        }),
      ).rejects.toThrow();
    } finally {
      globalThis.clearTimeout = originalClearTimeout;
    }

    expect(cleared).toHaveLength(2);
    expect(cleared.every((id) => id !== undefined)).toBe(true);
  });
});

describe("BulkOperationHandler", () => {
  test("should process items successfully", async () => {
    const items = [1, 2, 3, 4, 5];
    const operation = async (item: number) => item * 2;

    const result = await BulkOperationHandler.execute(items, operation, {
      concurrency: 2,
    });

    expect(result.successful.length).toBe(5);
    expect(result.failed.length).toBe(0);
    expect(result.summary.total).toBe(5);
    expect(result.summary.successful).toBe(5);
    expect(result.summary.failed).toBe(0);

    const results = result.successful.map((s) => s.result);
    expect(results).toEqual([2, 4, 6, 8, 10]);
  });

  test("should handle partial failures", async () => {
    const items = [1, 2, 3, 4, 5];
    const operation = async (item: number) => {
      if (item === 3) {
        throw new Error(`Failed to process ${item}`);
      }
      return item * 2;
    };

    const result = await BulkOperationHandler.execute(items, operation, {
      concurrency: 2,
      retryOptions: { maxAttempts: 1 },
    });

    expect(result.successful.length).toBe(4);
    expect(result.failed.length).toBe(1);
    expect(result.failed[0].item).toBe(3);
    expect(result.summary.successful).toBe(4);
    expect(result.summary.failed).toBe(1);
  });

  test("should retry failed operations", async () => {
    const items = [1, 2, 3];
    const attemptCounts = new Map<number, number>();

    const operation = async (item: number) => {
      const attempts = (attemptCounts.get(item) || 0) + 1;
      attemptCounts.set(item, attempts);

      if (item === 2 && attempts < 3) {
        throw new Error("Temporary failure");
      }
      return item * 2;
    };

    const result = await BulkOperationHandler.execute(items, operation, {
      concurrency: 1,
      retryOptions: {
        maxAttempts: 3,
        initialDelay: 10,
        retryCondition: () => true,
      },
    });

    expect(result.successful.length).toBe(3);
    expect(result.failed.length).toBe(0);
    expect(attemptCounts.get(2)).toBe(3); // Item 2 should have been retried
  });

  test("should call progress callback", async () => {
    const items = [1, 2, 3];
    const progressUpdates: Array<{
      completed: number;
      total: number;
      failed: number;
    }> = [];

    await BulkOperationHandler.execute(items, async (item) => item * 2, {
      concurrency: 1,
      onProgress: (completed, total, failed) => {
        progressUpdates.push({ completed, total, failed });
      },
    });

    expect(progressUpdates.length).toBe(3);
    expect(progressUpdates[0]).toEqual({ completed: 1, total: 3, failed: 0 });
    expect(progressUpdates[2]).toEqual({ completed: 3, total: 3, failed: 0 });
  });

  test("should fail fast when configured", async () => {
    const items = [1, 2, 3, 4, 5];
    const operation = async (item: number) => {
      if (item === 2) {
        throw new Error("First failure");
      }
      return item * 2;
    };

    const result = await BulkOperationHandler.execute(items, operation, {
      concurrency: 1,
      failFast: true,
      retryOptions: { maxAttempts: 1 },
    });

    // With failFast, we should have some failures and stop early
    expect(result.failed.length).toBeGreaterThan(0);
    expect(result.successful.length).toBeLessThan(items.length);
  });
});

describe("RateLimiter", () => {
  test("should allow requests within limit", async () => {
    const rateLimiter = new RateLimiter(3, 1000);

    // Should allow 3 requests
    await rateLimiter.acquire();
    await rateLimiter.acquire();
    await rateLimiter.acquire();

    expect(rateLimiter.getRemainingRequests()).toBe(0);
  });

  test("should block requests exceeding limit", async () => {
    const rateLimiter = new RateLimiter(2, 500);

    // Make 2 requests (should be allowed)
    await rateLimiter.acquire();
    await rateLimiter.acquire();

    expect(rateLimiter.canMakeRequest()).toBe(false);

    // Third request should be delayed
    const start = Date.now();
    await rateLimiter.acquire();
    const duration = Date.now() - start;

    expect(duration).toBeGreaterThan(400); // Should wait for window to reset
  });

  test("should reset window after time passes", async () => {
    const rateLimiter = new RateLimiter(2, 100);

    // Use up the limit
    await rateLimiter.acquire();
    await rateLimiter.acquire();
    expect(rateLimiter.canMakeRequest()).toBe(false);

    // Wait for window to reset
    await new Promise((resolve) => setTimeout(resolve, 150));

    expect(rateLimiter.canMakeRequest()).toBe(true);
    expect(rateLimiter.getRemainingRequests()).toBe(2);
  });
});
