import { useEffect, useRef, useState } from 'react'

// Returns [ref, seen]. `seen` turns true the first time the element comes within `margin`
// of the visible part of the page, and stays true after that.
export function useInView(margin = '250px') {
  const ref = useRef(null)
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    const node = ref.current
    if (seen || !node) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setSeen(true)
    }, { rootMargin: margin })
    observer.observe(node)
    return () => observer.disconnect()
  }, [margin, seen])

  return [ref, seen]
}
