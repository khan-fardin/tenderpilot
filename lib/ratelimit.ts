// Per-instance limiter. Production needs a shared store, because serverless instances do not share memory.
const hits = new Map<string, number[]>();
export function allow(ip: string, now = Date.now(), limit = 10, windowMs = 60_000): boolean {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) { hits.set(ip, recent); return false; }
  recent.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(ip, recent);
  return true;
}
