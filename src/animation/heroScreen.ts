import { ScrollTrigger } from 'gsap/ScrollTrigger'

const compactQuery = '(max-width: 768px), (pointer: coarse)'

// iPhone lays the page out short on the first paint, then grows the viewport
// when the browser bars hide. Measuring once from the full screen, and never
// shrinking it when those bars move, keeps the frame full-bleed from load.
const probe = document.createElement('div')
probe.style.cssText =
  'position:fixed;top:0;left:0;height:100lvh;width:0;pointer-events:none;visibility:hidden'
document.documentElement.appendChild(probe)

let lockedHeight = 0

function readScreenHeight() {
  const viewport = window.visualViewport
  const visual = viewport ? viewport.height + viewport.offsetTop : 0
  const layout = Math.max(window.innerHeight, document.documentElement.clientHeight, visual, probe.offsetHeight)
  const display = window.screen?.height ?? 0
  const fullDisplay = display > layout && display < layout * 1.6 ? display : 0
  return Math.ceil(Math.max(layout, fullDisplay))
}

function applyHeroScreen(allowShrink: boolean) {
  const compact = window.matchMedia(compactQuery).matches
  if (!compact) {
    lockedHeight = 0
    document.documentElement.style.removeProperty('--hero-screen')
    return
  }

  const next = readScreenHeight()
  if (!allowShrink && lockedHeight > 0 && next <= lockedHeight + 1) return
  if (next < 1 || next === lockedHeight) return
  lockedHeight = next
  document.documentElement.style.setProperty('--hero-screen', `${next}px`)
  window.requestAnimationFrame(() => ScrollTrigger.refresh())
}

applyHeroScreen(true)
window.addEventListener('resize', () => applyHeroScreen(false))
window.addEventListener('orientationchange', () => applyHeroScreen(true))
window.visualViewport?.addEventListener('resize', () => applyHeroScreen(false))
window.matchMedia(compactQuery).addEventListener('change', () => applyHeroScreen(true))
