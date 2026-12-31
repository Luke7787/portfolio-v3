import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { onPageScroll } from './pageScroll'

const compactQuery = '(max-width: 768px), (pointer: coarse)'

function isCompact() {
  return window.matchMedia(compactQuery).matches
}

function viewportBox() {
  const viewport = window.visualViewport
  const visual = viewport?.height ?? window.innerHeight
  const offset = Math.max(0, viewport?.offsetTop ?? 0)
  return {
    visual: Math.max(1, Math.ceil(visual)),
    offset,
    cover: Math.max(1, Math.ceil(offset + visual)),
  }
}

function clearFrame(section: HTMLElement) {
  if (section.dataset.viewportFrame !== 'true') return
  section.style.top = ''
  section.style.height = ''
  section.style.minHeight = ''
  section.style.maxHeight = ''
  delete section.dataset.viewportFrame
}

function setFrame(section: HTMLElement, top: string, height: string) {
  if (
    section.dataset.viewportFrame === 'true' &&
    section.style.top === top &&
    section.style.height === height &&
    section.style.minHeight === height &&
    section.style.maxHeight === 'none'
  ) {
    return
  }
  section.dataset.viewportFrame = 'true'
  section.style.top = top
  section.style.maxHeight = 'none'
  section.style.height = height
  section.style.minHeight = height
}

function syncCovering(section: Element | null, visual: number) {
  let covering = false
  if (section instanceof HTMLElement) {
    const rect = section.getBoundingClientRect()
    covering = rect.top < visual && rect.bottom >= visual - 2
  }
  document.documentElement.classList.toggle('hero-covering', covering)
}

function syncHeroFrame() {
  const section = document.querySelector('.scroll-sequence')
  if (!isCompact()) {
    document.documentElement.style.removeProperty('--hero-screen')
    document.documentElement.classList.remove('hero-covering')
    if (section instanceof HTMLElement) clearFrame(section)
    return
  }

  const box = viewportBox()
  const root = document.documentElement.style
  const screenHeight = `${box.cover}px`
  if (root.getPropertyValue('--hero-screen') !== screenHeight) {
    root.setProperty('--hero-screen', screenHeight)
  }
  if (!(section instanceof HTMLElement)) return

  const fixed = getComputedStyle(section).position === 'fixed'
  if (!fixed) {
    setFrame(section, '', `${box.cover}px`)
  } else {
    const rect = section.getBoundingClientRect()
    // A negative top while pinned means the frame slid up with the visual
    // viewport. Put it back on the screen the user can see.
    const top = rect.top < -1 || box.offset > 0 ? box.offset : 0
    const height = Math.ceil(Math.max(box.cover - top, box.visual, rect.height))
    setFrame(section, `${top}px`, `${height}px`)
  }
  syncCovering(section, box.visual)
}

// Measuring forces a layout, so run at most once per frame and only when
// the scroll position or viewport actually changed.
let frame = 0
function scheduleSync() {
  if (frame !== 0) return
  frame = window.requestAnimationFrame(() => {
    frame = 0
    syncHeroFrame()
  })
}

syncHeroFrame()
gsap.registerPlugin(ScrollTrigger)
// A refresh rewrites the pin's inline height, so reapply the cover after it.
ScrollTrigger.addEventListener('refresh', scheduleSync)

window.addEventListener('resize', scheduleSync)
window.addEventListener('orientationchange', scheduleSync)
onPageScroll(scheduleSync)
window.visualViewport?.addEventListener('resize', scheduleSync)
window.visualViewport?.addEventListener('scroll', scheduleSync)
window.matchMedia(compactQuery).addEventListener('change', scheduleSync)
