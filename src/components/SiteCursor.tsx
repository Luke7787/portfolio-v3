import { useEffect, useRef } from 'react'
import { onPageScroll } from '../animation/pageScroll.ts'

const interactiveSelector = 'a, button, input, textarea, select, summary, [role="button"]'

function SiteCursor() {
  const cursorRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef(false)

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)')
    const cursor = cursorRef.current
    if (!finePointer.matches || !cursor) return

    let pointerX = -100
    let pointerY = -100
    let scrollRequest = 0

    const syncState = (target: Element | null) => {
      const hovering =
        target !== null && target.closest(interactiveSelector) !== null
      const inHome =
        target !== null && target.closest('.scroll-sequence') !== null
      cursor.dataset.hover = hovering ? 'true' : 'false'
      if (scrollRef.current !== inHome) {
        scrollRef.current = inHome
        cursor.dataset.scroll = inHome ? 'true' : 'false'
      }
    }

    const place = (event: PointerEvent) => {
      pointerX = event.clientX
      pointerY = event.clientY
      cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-50%, -50%)`
      cursor.dataset.visible = 'true'
      syncState(event.target instanceof Element ? event.target : null)
    }

    const syncAtPointer = () => {
      scrollRequest = 0
      syncState(document.elementFromPoint(pointerX, pointerY))
    }

    const hide = () => {
      cursor.dataset.visible = 'false'
      cursor.dataset.scroll = 'false'
      scrollRef.current = false
    }

    const onScroll = () => {
      if (scrollRequest !== 0) return
      scrollRequest = window.requestAnimationFrame(syncAtPointer)
    }

    window.addEventListener('pointermove', place)
    window.addEventListener('pointerdown', place)
    const stopScroll = onPageScroll(onScroll)
    document.documentElement.addEventListener('mouseleave', hide)
    window.addEventListener('blur', hide)

    return () => {
      window.removeEventListener('pointermove', place)
      window.removeEventListener('pointerdown', place)
      stopScroll()
      document.documentElement.removeEventListener('mouseleave', hide)
      window.removeEventListener('blur', hide)
      if (scrollRequest !== 0) window.cancelAnimationFrame(scrollRequest)
    }
  }, [])

  return (
    <div className="site-cursor" ref={cursorRef} aria-hidden="true">
      <span className="site-cursor__scroll">
        <svg viewBox="0 0 20 30" aria-hidden="true">
          <rect x="2.5" y="1.5" width="15" height="27" rx="7.5" />
          <rect className="site-cursor__wheel" x="8.5" y="6" width="3" height="7" rx="1.5" />
        </svg>
      </span>
    </div>
  )
}

export default SiteCursor
