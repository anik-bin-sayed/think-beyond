const buckets = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(
  request: Request,
  scope: string,
  limit: number,
  windowMs: number,
) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    request.headers.get("x-real-ip") ??
    forwarded?.split(",").at(-1)?.trim() ??
    "local";
  const key = `${scope}:${ip}`;
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (buckets.size > 5000) {
    for (const [entry, value] of buckets)
      if (value.resetAt <= now) buckets.delete(entry);
  }
  return bucket.count <= limit
    ? null
    : Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
}
