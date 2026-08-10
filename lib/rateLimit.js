// Simple in-memory cache to prevent brute-force attempts on password protected links
const failedAttempts = new Map(); // Key: clientIp-alias, Value: { count, blockUntil }

// Checks if the client IP is currently blocked for a given link alias
export function checkRateLimit(ip, alias) {
  const key = `${ip}-${alias}`;
  const now = new Date();
  
  if (failedAttempts.has(key)) {
    const record = failedAttempts.get(key);
    if (record.blockUntil && record.blockUntil > now) {
      const remainingTime = Math.ceil((record.blockUntil - now) / 1000 / 60);
      return { blocked: true, remainingMinutes: remainingTime };
    }
  }
  return { blocked: false };
}

// Records a failed attempt and blocks the IP if attempts exceed 5
export function recordFailedAttempt(ip, alias) {
  const key = `${ip}-${alias}`;
  const now = new Date();
  let count = 1;
  
  if (failedAttempts.has(key)) {
    const record = failedAttempts.get(key);
    // If block expired, reset count
    if (record.blockUntil && record.blockUntil <= now) {
      count = 1;
    } else {
      count = record.count + 1;
    }
  }
  
  if (count >= 5) {
    const blockUntil = new Date(now.getTime() + 15 * 60 * 1000); // 15 minutes block
    failedAttempts.set(key, { count, blockUntil });
    return { blocked: true, remainingMinutes: 15 };
  } else {
    failedAttempts.set(key, { count, blockUntil: null });
    return { blocked: false, attemptsRemaining: 5 - count };
  }
}

// Resets failure counters upon a successful password check
export function resetRateLimit(ip, alias) {
  const key = `${ip}-${alias}`;
  failedAttempts.delete(key);
}
