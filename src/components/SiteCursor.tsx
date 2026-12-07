import { useEffect, useRef } from 'react'

const interactiveSelector = 'a, button, input, textarea, select, summary, [role="button"]'

function SiteCursor() {
  const cursorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)')
    const cursor = cursorRef.current
    if (!finePointer.matches || !cursor) return

    const place = (event: PointerEvent) => {
      cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-50%, -50%)`
      cursor.dataset.visible = 'true'
      const target = event.target
      const hovering =
        target instanceof Element && target.closest(interactiveSelector) !== null
      cursor.dataset.hover = hovering ? 'true' : 'false'
    }

    const hide = () => {
      cursor.dataset.visible = 'false'
    }

    window.addEventListener('pointermove', place)
    window.addEventListener('pointerdown', place)
    document.documentElement.addEventListener('mouseleave', hide)

    return () => {
      window.removeEventListener('pointermove', place)
      window.removeEventListener('pointerdown', place)
      document.documentElement.removeEventListener('mouseleave', hide)
    }
  }, [])

  return <div className="site-cursor" ref={cursorRef} aria-hidden="true" />
}

export default SiteCursor
