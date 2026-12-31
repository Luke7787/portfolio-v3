import { useEffect, useRef } from 'react'
import {
  bodyScrolls,
  onPageScroll,
  pageScrollTop,
  pageViewportHeight,
} from '../animation/pageScroll.ts'

const hideDelayMs = 500
const desktopQuery = '(min-width: 769px) and (pointer: fine)'

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function scrollMetrics() {
  if (bodyScrolls) {
    const scroller = document.body
    return {
      top: scroller.scrollTop,
      height: scroller.scrollHeight,
      view: scroller.clientHeight,
    }
  }

  return {
    top: pageScrollTop(),
    height: document.documentElement.scrollHeight,
    view: window.innerHeight,
  }
}

function inHomeSection() {
  const home = document.getElementById('home')
  const view = pageViewportHeight()
  if (!home) return pageScrollTop() < view
  const rect = home.getBoundingClientRect()
  return rect.bottom > view * 0.08 && rect.top < view
}

function ScrollIndicator() {
  const trackRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const track = trackRef.current
    const bar = barRef.current
    if (!track || !bar) return

    const desktop = window.matchMedia(desktopQuery)
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let hideTimer = 0
    let visible = false
    let thumbRatio = 0.1
    let frame = 0

    const measureThumb = () => {
      const { height, view } = scrollMetrics()
      thumbRatio = clamp(view / Math.max(height, 1), 0.1, 0.25)
      bar.style.height = `${thumbRatio * 100}%`
    }

    const placeBar = (animate: boolean) => {
      const { top, height, view } = scrollMetrics()
      const maxScroll = Math.max(height - view, 1)
      const progress = clamp(top / maxScroll, 0, 1)
      const travel = track.offsetHeight * (1 - thumbRatio)
      bar.style.transitionDuration = animate && !reducedMotion.matches ? '' : '0s'
      bar.style.transform = `translateY(${progress * travel}px)`
    }

    const hide = () => {
      visible = false
      track.classList.remove('is-visible')
    }

    const show = () => {
      if (!visible) {
        visible = true
        track.classList.add('is-visible')
      }
      window.clearTimeout(hideTimer)
      hideTimer = window.setTimeout(hide, hideDelayMs)
    }

    const update = (fromScroll: boolean) => {
      frame = 0
      if (!desktop.matches || inHomeSection()) {
        hide()
        measureThumb()
        placeBar(false)
        return
      }
      measureThumb()
      placeBar(fromScroll)
      if (fromScroll) show()
    }

    const onScroll = () => {
      if (frame !== 0) return
      frame = window.requestAnimationFrame(() => update(true))
    }

    const onResize = () => {
      if (frame !== 0) return
      frame = window.requestAnimationFrame(() => update(false))
    }

    measureThumb()
    placeBar(false)
    const stopScroll = onPageScroll(onScroll)
    window.addEventListener('resize', onResize)
    desktop.addEventListener('change', onResize)

    return () => {
      stopScroll()
      window.removeEventListener('resize', onResize)
      desktop.removeEventListener('change', onResize)
      window.clearTimeout(hideTimer)
      if (frame !== 0) window.cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="scroll-indicator" ref={trackRef} aria-hidden="true">
      <div className="scroll-indicator__bar" ref={barRef} />
    </div>
  )
}

export default ScrollIndicator
