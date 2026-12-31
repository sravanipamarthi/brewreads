// Basic per-process protection for the free single-instance hosting configuration.
export function rateLimit({ limit = 15, windowMs = 15 * 60 * 1000, key = req => req.ip } = {}) {
  const entries = new Map()
  return (req, res, next) => {
    const now = Date.now()
    for (const [id, entry] of entries) if (entry.reset <= now) entries.delete(id)
    const id = key(req)
    let entry = entries.get(id)
    if (!entry) {
      if (entries.size >= 10000) return res.status(503).json({ message: 'Service busy. Please try later.' })
      entry = { count: 0, reset: now + windowMs }
      entries.set(id, entry)
    }
    if (++entry.count > limit) {
      res.set('Retry-After', String(Math.ceil((entry.reset - now) / 1000)))
      return res.status(429).json({ message: 'Too many requests. Please wait and try again.' })
    }
    next()
  }
}
