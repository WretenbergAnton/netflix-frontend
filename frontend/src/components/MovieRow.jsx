import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'

// A titled row of cards that scrolls sideways. Arrow buttons appear on hover and only
// on the sides where there is more to see.
export default function MovieRow({ title, children }) {
  const track = useRef(null)
  const [more, setMore] = useState({ left: false, right: false })

  const measure = useCallback(() => {
    const el = track.current
    if (!el) return
    const left = el.scrollLeft > 4
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
    setMore((now) => (now.left === left && now.right === right ? now : { left, right }))
  }, [])

  useEffect(() => {
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(track.current)
    return () => observer.disconnect()
  }, [measure, children])

  // Move almost one full row width in the given direction (-1 or 1)
  function step(direction) {
    const el = track.current
    el.scrollBy({ left: direction * el.clientWidth * 0.85, behavior: 'smooth' })
  }

  const arrow = 'absolute top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-white opacity-0 ring-1 ring-white/20 backdrop-blur-md transition hover:scale-110 hover:bg-black/90 focus-visible:opacity-100 group-hover/row:opacity-100 sm:flex'

  return (
    <section className="mb-9">
      <h2 className="mb-1 text-lg font-semibold tracking-tight text-white sm:text-xl">{title}</h2>
      <div className="group/row relative">
        {more.left && (
          <button type="button" onClick={() => step(-1)} aria-label={`Scroll ${title} back`} className={`${arrow} -left-3`}>
            <Icon name="left" />
          </button>
        )}
        <div ref={track} onScroll={measure} className="-mx-4 flex snap-x gap-3 overflow-x-auto scroll-px-4 px-4 pb-5 pt-3 no-scrollbar sm:-mx-12 sm:scroll-px-12 sm:px-12">
          {children}
        </div>
        {more.right && (
          <button type="button" onClick={() => step(1)} aria-label={`Scroll ${title} forward`} className={`${arrow} -right-3`}>
            <Icon name="right" />
          </button>
        )}
      </div>
    </section>
  )
}
