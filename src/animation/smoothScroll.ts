import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import {
  bodyScrolls,
  notifyPageScroll,
  onPageScroll,
  pageScrollTop,
  pageViewportHeight,
  scrollPageTo,
} from './pageScroll'

gsap.registerPlugin(ScrollTrigger)

export const pinScreens = 0.75
export const maxScrubFramesPerSecond = 72
const scrollLerp = 0.2
// The lead cap stays at the distance tuned for the slower lerp, so a flick
// still travels far enough for the sequence to play. The higher lerp only
// shortens how long the page takes to catch that target.
const leadLerp = 0.1

export function pinDistance() {
  return Math.round(pageViewportHeight() * pinScreens)
}

// The pin holds the frames for pinScreens viewports. One more viewport of
// scroll carries the section off the top, and the sequence keeps playing
// across that exit, so the scrub covers both.
export function frameScrubDistance() {
  return pinDistance() + pageViewportHeight()
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

export function startAtHome() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  if (location.hash) history.replaceState(null, '', location.pathname + location.search)
  window.scrollTo(0, 0)
  scrollPageTo(0)
  ScrollTrigger.clearScrollMemory('manual')
  smoothScroll?.scrollTo(0, { immediate: true, force: true })
}

export function startSmoothScroll(frameCount: number) {
  startAtHome()
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let framesPerSecond = 60
  const scroll = {
    lenis: null as Lenis | null,
  }

  const content = document.getElementById('root')
  const lenis = new Lenis({
    ...(bodyScrolls && content ? { wrapper: document.body, content } : {}),
    lerp: scrollLerp,
    smoothWheel: true,
    autoRaf: false,
    virtualScroll(data) {
      const current = scroll.lenis
      if (!current || reducedMotion.matches || data.deltaY === 0) return true

      // A raw flick sets a scroll target far past the pinned sequence, so the
      // page reaches the next section before any frames have been shown.
      // Limiting how far the target can lead the animated scroll keeps a fast
      // flick inside the sequence long enough for it to play.
      const refreshRate = clamp(framesPerSecond, 30, 160)
      const peakPixelsPerSecond =
        (maxScrubFramesPerSecond / Math.max(1, frameCount - 1)) * frameScrubDistance()
      const maxLead = peakPixelsPerSecond / (leadLerp * refreshRate)
      const cappedLead = clamp(
        current.targetScroll + data.deltaY - current.animatedScroll,
        -maxLead,
        maxLead,
      )
      const cappedDelta = current.animatedScroll + cappedLead - current.targetScroll
      data.deltaY =
        cappedDelta === 0 ? Math.sign(data.deltaY) * 0.01 : cappedDelta
      return true
    },
  })
  // On a phone Lenis only animates menu jumps. Its idle timer otherwise
  // flips a class on the scroller as a flick comes to rest, restyling the
  // page right as the held hero frame settles.
  if (bodyScrolls) {
    const root = document.body
    root.classList.remove('lenis-scrolling', 'lenis-smooth')
    Object.assign(lenis, {
      updateClassName() {
        root.classList.toggle('lenis', true)
        root.classList.toggle('lenis-stopped', lenis.isStopped)
      },
    })
  }
  scroll.lenis = lenis
  smoothScroll = lenis
  lenis.scrollTo(0, { immediate: true, force: true })

  lenis.on('scroll', ScrollTrigger.update)

  const tick = (time: number, deltaTime: number) => {
    if (deltaTime > 0) framesPerSecond = clamp(1000 / deltaTime, 30, 160)
    lenis.raf(time * 1000)
  }

  gsap.ticker.add(tick, false, true)
  ScrollTrigger.refresh()

  const onPageShow = (event: PageTransitionEvent) => {
    if (!event.persisted) return
    startAtHome()
    notifyPageScroll()
  }
  window.addEventListener('pageshow', onPageShow)

  return () => {
    window.removeEventListener('pageshow', onPageShow)
    gsap.ticker.remove(tick)
    lenis.destroy()
    scroll.lenis = null
    smoothScroll = null
  }
}

let smoothScroll: Lenis | null = null
let lockedScrollTop: number | null = null

export function setScrollLocked(locked: boolean) {
  if (smoothScroll) {
    if (locked) {
      if (lockedScrollTop !== null) return
      lockedScrollTop = pageScrollTop()
      smoothScroll.stop()
    } else {
      const scrollTop = lockedScrollTop
      if (scrollTop === null) return
      lockedScrollTop = null
      smoothScroll.start()
      smoothScroll.scrollTo(scrollTop, { immediate: true, force: true })
    }
    return
  }
  const scroller = bodyScrolls ? document.body : document.documentElement
  if (locked) {
    if (lockedScrollTop !== null) return
    lockedScrollTop = pageScrollTop()
    scroller.style.overflow = 'hidden'
  } else {
    const scrollTop = lockedScrollTop
    if (scrollTop === null) return
    scroller.style.overflow = ''
    lockedScrollTop = null
    scrollPageTo(scrollTop)
  }
}

export function scrollToTarget(top: number, onComplete?: () => void) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const finish = () => onComplete?.()
  const lenis = smoothScroll
  if (!lenis || reducedMotion) {
    scrollPageTo(top, reducedMotion ? 'auto' : 'smooth')
    if (reducedMotion || !onComplete) {
      finish()
      return
    }
    const stop = onPageScroll(() => {
      stop()
      finish()
    }, 'scrollend')
    return
  }

  const distance = Math.abs(top - pageScrollTop())
  const duration = Math.min(1.35, Math.max(0.7, distance / 1600))
  lenis.scrollTo(top, { duration, force: true, onComplete: finish })
}
