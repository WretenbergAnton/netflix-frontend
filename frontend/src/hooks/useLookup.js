import { useEffect, useState } from 'react'

// Builds a hook around an async lookup. Each key is fetched once per session: answers are
// cached, and components that ask for the same key while it is loading share one request.
export function createLookup(load) {
  const cache = new Map()
  const pending = new Map()

  function fetchOnce(key) {
    if (!pending.has(key)) {
      const promise = load(key)
        .then((value) => { cache.set(key, value) })
        .finally(() => pending.delete(key))
      pending.set(key, promise)
    }
    return pending.get(key)
  }

  // Returns the cached answer for `key`, or null while it loads (or when `enabled` is false)
  return function useLookup(key, enabled = true) {
    const [, rerender] = useState(0)

    useEffect(() => {
      if (!enabled || key == null || cache.has(key)) return
      let active = true
      // A failed lookup is not cached, so it is simply tried again the next time it is needed
      fetchOnce(key).then(() => { if (active) rerender((n) => n + 1) }, () => {})
      return () => { active = false }
    }, [key, enabled])

    return key != null && cache.has(key) ? cache.get(key) : null
  }
}
