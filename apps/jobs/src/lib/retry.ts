export interface RetryOptions {
  maxAttempts: number;
  factor: number;
  minTimeoutInMs: number;
  maxTimeoutInMs: number;
  randomize?: boolean;
}

function delayForAttempt(attempt: number, opts: RetryOptions): number {
  const base = Math.min(
    opts.minTimeoutInMs * opts.factor ** (attempt - 1),
    opts.maxTimeoutInMs
  );
  return opts.randomize ? base * (0.5 + Math.random()) : base;
}

export async function withRetry<T>(fn: () => Promise<T>, opts: RetryOptions): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= opts.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt === opts.maxAttempts) break;
      await new Promise((resolve) => setTimeout(resolve, delayForAttempt(attempt, opts)));
    }
  }

  throw lastError;
}
