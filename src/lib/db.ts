import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

type Sql = NeonQueryFunction<false, false>;

let cached: Sql | null | undefined;

/** Lazy Neon client — null when DATABASE_URL is unset (local without waitlist DB). */
export function getSql(): Sql | null {
  if (cached !== undefined) return cached;
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    cached = null;
    return null;
  }
  cached = neon(url);
  return cached;
}

/** Test helper — reset lazy cache between cases. */
export function resetSqlCacheForTests(): void {
  cached = undefined;
}
