import { onPageScroll, pageViewportHeight } from './pageScroll'

type RevealPiece = {
  node: HTMLElement
  offset: number
  rise: number
  scale: number
  signature: string
}

type RevealEntry = {
  section: HTMLElement
  pieces: RevealPiece[]
}

export type RevealSpec = {
  node: HTMLElement
  offset: number
  rise: number
  scale?: number
}

const entries = new Set<RevealEntry>()
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
let frameRequest = 0
let listening = false
let stopScroll = () => {}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function smooth(value: number) {
  return value * value * (3 - 2 * value)
}

function sectionPresence(rect: DOMRect, view: number) {
  const fadeEdge = view * 0.48
  const fadeDistance = view * 0.36
  const entered = 1 - clamp((rect.top - view * 0.12) / fadeDistance, 0, 1)
  const remaining = clamp((rect.bottom - fadeEdge) / fadeDistance, 0, 1)
  return Math.min(entered, remaining)
}

function renderPiece(piece: RevealPiece, amount: number) {
  let opacity = ''
  let transform = ''
  let signature = 'settled'

  if (amount <= 0.999) {
    const rise = (piece.rise * (1 - amount)).toFixed(2)
    const scale = piece.scale + (1 - piece.scale) * amount
    opacity = amount.toFixed(3)
    transform =
      piece.scale === 1
        ? `translate3d(0, ${rise}px, 0)`
        : `translate3d(0, ${rise}px, 0) scale(${scale.toFixed(4)})`
    signature = `${opacity}|${transform}`
  }

  if (piece.signature === signature) return
  piece.signature = signature
  piece.node.style.opacity = opacity
  piece.node.style.transform = transform
}

function applyEntry(entry: RevealEntry, view: number) {
  if (motionQuery.matches) {
    entry.pieces.forEach((piece) => renderPiece(piece, 1))
    return
  }

  const rect = entry.section.getBoundingClientRect()
  if (rect.bottom < -80 || rect.top > view * 1.4) {
    const amount = rect.bottom < 0 ? 1 : 0
    entry.pieces.forEach((piece) => renderPiece(piece, amount))
    return
  }

  const presence = sectionPresence(rect, view)
  entry.pieces.forEach((piece) => {
    const amount = smooth(clamp((presence - piece.offset) / (1 - piece.offset), 0, 1))
    renderPiece(piece, amount)
  })
}

function applyAll() {
  frameRequest = 0
  const view = pageViewportHeight()
  entries.forEach((entry) => applyEntry(entry, view))
}

function requestApply() {
  if (frameRequest !== 0) return
  frameRequest = window.requestAnimationFrame(applyAll)
}

function onMotionChange() {
  entries.forEach((entry) => {
    entry.pieces.forEach((piece) => {
      piece.signature = ''
    })
  })
  applyAll()
}

function ensureListening() {
  if (listening) return
  listening = true
  stopScroll = onPageScroll(requestApply)
  window.addEventListener('resize', requestApply)
  motionQuery.addEventListener('change', onMotionChange)
}

function stopListening() {
  if (!listening) return
  listening = false
  stopScroll()
  window.removeEventListener('resize', requestApply)
  motionQuery.removeEventListener('change', onMotionChange)
  if (frameRequest !== 0) {
    window.cancelAnimationFrame(frameRequest)
    frameRequest = 0
  }
}

export function bindSectionReveal(section: HTMLElement, specs: RevealSpec[]) {
  const entry: RevealEntry = {
    section,
    pieces: specs.map((piece) => ({
      node: piece.node,
      offset: piece.offset,
      rise: piece.rise,
      scale: piece.scale ?? 1,
      signature: '',
    })),
  }

  entries.add(entry)
  ensureListening()
  applyEntry(entry, pageViewportHeight())

  return () => {
    entries.delete(entry)
    entry.pieces.forEach((piece) => {
      piece.node.style.opacity = ''
      piece.node.style.transform = ''
    })
    if (entries.size === 0) stopListening()
  }
}
