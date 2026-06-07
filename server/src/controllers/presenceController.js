// Simple in-memory presence tracker using last-seen timestamps
const presenceMap = new Map(); // userId -> lastSeenTimestamp

export const presenceMiddleware = (req, res, next) => {
  // Attach presence heartbeat hook
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (req.user?.user_id) {
      presenceMap.set(req.user.user_id, Date.now());
    }
    return originalJson(body);
  };
  next();
};

export const ssePresence = (req, res) => {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no"
  });

  // Send initial count
  const getCount = () => {
    const cutoff = Date.now() - 2 * 60 * 1000; // 2 min
    for (const [userId, ts] of presenceMap) {
      if (ts < cutoff) presenceMap.delete(userId);
    }
    return presenceMap.size;
  };

  res.write(`data: ${JSON.stringify({ online: Math.max(1, getCount()) })}\n\n`);

  const interval = setInterval(() => {
    res.write(`data: ${JSON.stringify({ online: Math.max(1, getCount()) })}\n\n`);
  }, 10000);

  req.on("close", () => {
    clearInterval(interval);
  });
};