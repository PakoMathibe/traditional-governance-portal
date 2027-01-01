import { timingSafeEqual } from "node:crypto";

export function safeSecretMatch(provided, expected) {
  if (!provided || !expected) return false;
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function parseBatchSize(body) {
  if (!body || typeof body !== "object" || Array.isArray(body) || !("batch_size" in body)) {
    return 10;
  }

  const candidate = body.batch_size;
  if (!Number.isInteger(candidate) || candidate < 1 || candidate > 10) {
    throw new RangeError("batch_size must be an integer between 1 and 10");
  }

  return candidate;
}
