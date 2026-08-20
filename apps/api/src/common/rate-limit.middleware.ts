import type { NextFunction, Request, Response } from 'express';

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();
const WINDOW_MS = 60_000;

export function sensitiveRouteRateLimit(request: Request, response: Response, next: NextFunction): void {
  const maximum = request.method === 'POST' && request.path === '/api/auth/login'
    ? 10
    : request.method === 'POST' && request.path === '/api/events'
      ? 120
      : 0;
  if (!maximum) return next();

  const ip = trustedClientIp(request);
  const key = `${request.path}:${ip}`;
  const now = Date.now();
  const current = buckets.get(key);
  const bucket = !current || current.resetAt <= now ? { count: 0, resetAt: now + WINDOW_MS } : current;
  bucket.count += 1;
  buckets.set(key, bucket);
  response.setHeader('RateLimit-Limit', String(maximum));
  response.setHeader('RateLimit-Remaining', String(Math.max(0, maximum - bucket.count)));
  if (bucket.count > maximum) {
    response.setHeader('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1_000)));
    response.status(429).json({ statusCode: 429, message: 'Too many requests' });
    return;
  }
  if (buckets.size > 10_000) {
    for (const [bucketKey, value] of buckets) if (value.resetAt <= now) buckets.delete(bucketKey);
  }
  next();
}

function trustedClientIp(request: Request): string {
  if (process.env.TRUST_PROXY === 'true') {
    const forwarded = request.headers['x-forwarded-for'];
    const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim();
    if (first && /^[0-9a-f:.]+$/i.test(first)) return first;
  }
  return request.socket.remoteAddress ?? 'unknown';
}
