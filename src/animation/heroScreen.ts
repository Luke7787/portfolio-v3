import { gsap } from 'gsap'

const compactQuery = '(max-width: 768px), (pointer: coarse)'

// 100lvh is the tallest CSS viewport. iOS often reports it late, and it
// does not move when the bars slide, so it is only one of the measurements.
const probe = document.createElement('div')
probe.style.cssText =
  'position:fixed;top:0;left:0;height:100lvh;width:0;pointer-events:none;visibility:hidden'
document.documentElement.appendChild(probe)

function isCompact() {
  return window.matchMedia(compactQuery).matches
}

function displayHeight() {
  const screen = window.screen
  if (!screen) return 0
  // screen.height can stay at the portrait size after a rotation.
  return window.innerHeight >= window.innerWidth ? screen.height : screen.width
}

function viewportBox() {
  const viewport = window.visualViewport
  const visual = viewport?.height ?? window.innerHeight
  const offset = Math.max(0, viewport?.offsetTop ?? 0)
  const layout = Math.max(
    window.innerHeight,
    document.documentElement.clientHeight,
    visual,
    probe.offsetHeight,
  )
  const display = displayHeight()
  // A phone screen is taller than the page viewport. A desktop monitor is not.
  const fullDisplay = display > layout && display < layout * 1.6 ? display : 0
  const cover = Math.ceil(Math.max(layout, fullDisplay, offset + visual))
  return { visual: Math.ceil(visual), offset, cover }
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

// Safari pins the hero to the layout viewport. On a phone the visible
// screen moves when the bars show, and the pin's max-height can lock the
// frame to a short first measurement. Keep the frame on the visible screen
// and tall enough to cover it, including after the bars come back.
function syncHeroFrame() {
  const section = document.querySelector('.scroll-sequence')
  if (!isCompact()) {
    document.documentElement.style.removeProperty('--hero-screen')
    if (section instanceof HTMLElement) clearFrame(section)
    return
  }

  const box = viewportBox()
  document.documentElement.style.setProperty('--hero-screen', `${box.cover}px`)
  if (!(section instanceof HTMLElement)) return

  const fixed = getComputedStyle(section).position === 'fixed'
  if (!fixed) {
    setFrame(section, '', `${box.cover}px`)
    return
  }

  const rect = section.getBoundingClientRect()
  // A negative top while pinned means the frame slid up with the visual
  // viewport. Put it back on the screen the user can see. Height stays at
  // the large cover so the bottom still reaches past the toolbar.
  const top = rect.top < -1 || box.offset > 0 ? box.offset : 0
  const height = Math.ceil(Math.max(box.cover - top, box.visual, rect.height))
  setFrame(section, `${top}px`, `${height}px`)
}

syncHeroFrame()
// ScrollTrigger writes the pin styles during scroll. Running after that
// keeps the cover from being clamped back to the short measurement.
gsap.ticker.add(syncHeroFrame)

window.addEventListener('resize', syncHeroFrame)
window.addEventListener('orientationchange', syncHeroFrame)
window.addEventListener('scroll', syncHeroFrame, { passive: true })
window.visualViewport?.addEventListener('resize', syncHeroFrame)
window.visualViewport?.addEventListener('scroll', syncHeroFrame)
window.matchMedia(compactQuery).addEventListener('change', syncHeroFrame)
