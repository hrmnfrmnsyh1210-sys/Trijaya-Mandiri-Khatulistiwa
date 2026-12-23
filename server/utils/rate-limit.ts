/**
 * Pembatas laju sederhana berbasis memori (per isolate).
 * Cukup untuk mencegah brute force / spam dasar pada login & formulir publik.
 */
const buckets = new Map<string, number[]>()

export function assertRateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now()
  const recent = (buckets.get(key) || []).filter((time) => now - time < windowMs)

  if (recent.length >= limit) {
    throw createError({
      statusCode: 429,
      message: 'Terlalu banyak percobaan. Silakan coba lagi beberapa saat lagi.',
    })
  }

  recent.push(now)
  buckets.set(key, recent)

  if (buckets.size > 1000) {
    for (const [bucketKey, timestamps] of buckets) {
      if (!timestamps.some((time) => now - time < windowMs)) buckets.delete(bucketKey)
    }
  }
}
