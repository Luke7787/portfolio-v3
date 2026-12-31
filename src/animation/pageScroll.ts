import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { compactSequence } from './frameAssets'

// On a phone the body scrolls instead of the window. Safari never resizes
// a body scroller when its toolbar moves, so the sticky hero holds still
// as a flick settles, and it still paints under the toolbar.
export const bodyScrolls = compactSequence

gsap.registerPlugin(ScrollTrigger)
if (bodyScrolls) {
  document.documentElement.classList.add('body-scroll')
  ScrollTrigger.defaults({ scroller: document.body })
}

function scrollTarget(): HTMLElement | Window {
  return bodyScrolls ? document.body : window
}

export function pageScrollTop() {
  return bodyScrolls ? document.body.scrollTop : window.scrollY
}

export function pageViewportHeight() {
  return bodyScrolls
    ? Math.ceil(window.visualViewport?.height ?? window.innerHeight)
    : window.innerHeight
}

export function scrollPageTo(top: number, behavior: ScrollBehavior = 'auto') {
  scrollTarget().scrollTo({ top, behavior })
}

export function onPageScroll(listener: () => void, eventName: 'scroll' | 'scrollend' = 'scroll') {
  const target = scrollTarget()
  target.addEventListener(eventName, listener, { passive: true })
  return () => target.removeEventListener(eventName, listener)
}

export function notifyPageScroll() {
  scrollTarget().dispatchEvent(new Event('scroll'))
}
