const WINDOW_MS = 10_000;
const MAX_REQUESTS = 900;

// ip -> { count, startTime }
const requests = new Map();

// Remove finished windows so the map cannot grow forever
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of requests) {
    if (now - entry.startTime >= WINDOW_MS) {
      requests.delete(ip);
    }
  }
}, WINDOW_MS).unref();

const rateLimiter = (req, res, next) => {
  // Real client IP: Express reads it from nginx's X-Forwarded-For (step 1.2)
  const ip = req.ip;
  const now = Date.now();
  const entry = requests.get(ip);

  if (!entry || now - entry.startTime >= WINDOW_MS) {
    requests.set(ip, { count: 1, startTime: now });
    return next();
  }

  entry.count++;

  if (entry.count > MAX_REQUESTS) {
    const retryAfterSeconds = Math.ceil(
      (entry.startTime + WINDOW_MS - now) / 1000,
    );
    res.set("Retry-After", String(retryAfterSeconds));
    return res.status(429).json({ message: "Too many requests" });
  }

  next();
};

module.exports = rateLimiter;
