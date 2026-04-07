// lib/rateLimit.ts — Simple in-memory rate limiter

const rateLimitMap = new Map<string, { count: number; resetAt: number }>()

/**
 * Returns true if the request is allowed, false if rate-limited.
 * @param key - Unique key (e.g., userId or IP)
 * @param maxPerMinute - Requests allowed per 60s window (default: 10)
 */
export function checkRateLimit(key: string, maxPerMinute = 10): boolean {
  const now = Date.now()
  const entry = rateLimitMap.get(key)

  if (!entry || entry.resetAt < now) {
    rateLimitMap.set(key, { count: 1, resetAt: now + 60_000 })
    return true
  }

  if (entry.count >= maxPerMinute) return false
  entry.count++
  return true
}
