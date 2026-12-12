import { useEffect, useRef } from 'react'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])'

// Behaviour every dialog shares: Escape closes it, the page behind stops scrolling, Tab stays
// inside, and focus goes back to where it came from when the dialog closes.
// Returns a ref for the dialog element (give that element tabIndex={-1}).
export function useDialog(onClose) {
  const ref = useRef(null)

  // Always call the latest onClose without re-running the effect below when it changes
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })

  useEffect(() => {
    const dialog = ref.current
    const opener = document.activeElement
    const scroll = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    if (!dialog.contains(document.activeElement)) dialog.focus()

    function onKey(event) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        close.current()
      }
      if (event.key !== 'Tab') return
      const items = [...dialog.querySelectorAll(FOCUSABLE)]
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = scroll
      opener?.focus?.()
    }
  }, [])

  return ref
}
