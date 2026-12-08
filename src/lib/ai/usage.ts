import type { AITaskType, ProviderId } from "./types";

export interface UsageEvent {
  timestamp: string;
  provider: ProviderId;
  model: string;
  taskType: AITaskType;
  inputTokens: number;
  outputTokens: number;
  tokenSource: "provider" | "estimated";
  latencyMs: number;
  retries: number;
  validationFailed: boolean;
  rateLimited: boolean;
  errorCode?: string;
}

const MAX_EVENTS = 200;
const WINDOW_MS = 60_000;
const DEFAULT_MAX_REQUESTS_PER_MINUTE = 12;

const events: UsageEvent[] = [];
const bucketTimestamps = new Map<string, number[]>();
const circuitState = new Map<
  ProviderId,
  { failures: number; openUntil: number }
>();

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(Buffer.byteLength(text, "utf8") / 4));
}

export function checkRateLimit(
  bucketKey: string,
  limit = DEFAULT_MAX_REQUESTS_PER_MINUTE,
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();
  const list = (bucketTimestamps.get(bucketKey) ?? []).filter(
    (ts) => now - ts < WINDOW_MS,
  );
  if (list.length >= limit) {
    const oldest = list[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((WINDOW_MS - (now - oldest)) / 1000),
    );
    bucketTimestamps.set(bucketKey, list);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }
  list.push(now);
  bucketTimestamps.set(bucketKey, list);
  return {
    allowed: true,
    remaining: Math.max(0, limit - list.length),
    retryAfterSeconds: 0,
  };
}

export function isCircuitOpen(provider: ProviderId): boolean {
  const state = circuitState.get(provider);
  if (!state) return false;
  if (Date.now() >= state.openUntil) {
    circuitState.delete(provider);
    return false;
  }
  return state.failures >= 3;
}

export function recordProviderSuccess(provider: ProviderId): void {
  circuitState.delete(provider);
}

export function recordProviderFailure(provider: ProviderId): void {
  const current = circuitState.get(provider) ?? { failures: 0, openUntil: 0 };
  const failures = current.failures + 1;
  circuitState.set(provider, {
    failures,
    openUntil: failures >= 3 ? Date.now() + 30_000 : 0,
  });
}

export function recordUsage(event: UsageEvent): void {
  events.push(event);
  if (events.length > MAX_EVENTS) events.shift();
}

export function getUsageSummary() {
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let providerReportedCalls = 0;
  let estimatedCalls = 0;
  let validationFailures = 0;
  let rateLimitEvents = 0;
  let errorCount = 0;
  let totalLatency = 0;
  const byProvider: Record<string, number> = {};

  for (const e of events) {
    totalInputTokens += e.inputTokens;
    totalOutputTokens += e.outputTokens;
    if (e.tokenSource === "provider") providerReportedCalls++;
    else estimatedCalls++;
    if (e.validationFailed) validationFailures++;
    if (e.rateLimited) rateLimitEvents++;
    if (e.errorCode) errorCount++;
    totalLatency += e.latencyMs;
    byProvider[e.provider] = (byProvider[e.provider] ?? 0) + 1;
  }

  return {
    requestCount: events.length,
    byProvider,
    totalInputTokens,
    totalOutputTokens,
    providerReportedCalls,
    estimatedCalls,
    validationFailures,
    rateLimitEvents,
    errorCount,
    averageLatencyMs: events.length
      ? Math.round(totalLatency / events.length)
      : 0,
  };
}

export function resetUsageForTests(): void {
  events.length = 0;
  bucketTimestamps.clear();
  circuitState.clear();
}
