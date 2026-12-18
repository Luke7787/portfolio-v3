import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { compactSequence, frameSource, frameUrls } from '../animation/frameAssets.ts'
import {
  maxScrubFramesPerSecond,
  pinDistance,
  pinScreens,
} from '../animation/smoothScroll.ts'

gsap.registerPlugin(ScrollTrigger)

const sourceWidth = frameSource.width
const sourceHeight = frameSource.height
const maxDevicePixelRatio = frameSource.maxPixelRatio
const maxConcurrentLoads = compactSequence ? 2 : 4
const sharpBehind = 2
const sharpAhead = 3
const previewBehind = compactSequence ? 4 : 8
const previewAhead = compactSequence ? 12 : 16
// Portrait cover-crop is a narrow slice. On a phone the middle of the
// frame is mostly river and rooftops, so the slice sits toward the pagoda.
const coverFocusX = compactSequence ? 0.82 : 0.5

type CachedFrame = {
  bitmap: ImageBitmap
  width: number
  height: number
}

function requireValue<T>(value: T | null, message: string): T {
  if (value === null) throw new Error(message)
  return value
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

type ScrollFrameSequenceProps = {
  onFirstFrameReady: () => void
}

function ScrollFrameSequence({ onFirstFrameReady }: ScrollFrameSequenceProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const section = requireValue(
      sectionRef.current,
      'Unable to find the animated section.',
    )
    const canvas = requireValue(
      canvasRef.current,
      'Unable to find the animated canvas.',
    )
    const context = requireValue(
      canvas.getContext('2d', { alpha: false }),
      'Unable to initialize the animated canvas context.',
    )

    const lastFrame = frameUrls.length - 1
    let disposed = false
    let motionAllowed = false
    let generation = 0
    let target = 0
    let shown = 0
    let pinProgress = 0
    let decodeWidth = 0
    let decodeHeight = 0
    let sharpWidth = 0
    let sharpHeight = 0
    let cacheVersion = 0
    let paintedVersion = -1
    let hasReportedFirstFrame = false
    let paintRequest: number | null = null
    let resizeRequest: number | null = null
    const cache = new Map<number, CachedFrame>()
    const sharpCache = new Map<number, CachedFrame>()
    const loading = new Map<string, AbortController>()
    const failed = new Set<number>()
    const sharpFailed = new Set<number>()

    function isFresh(index: number) {
      const entry = cache.get(index)
      return (
        entry !== undefined &&
        entry.width === decodeWidth &&
        entry.height === decodeHeight
      )
    }

    function canTravelThrough(index: number) {
      return isFresh(index) || failed.has(index)
    }

    function layout() {
      const viewWidth = Math.max(1, section.clientWidth)
      const viewHeight = Math.max(1, section.clientHeight)
      const pixelRatio = Math.min(window.devicePixelRatio || 1, maxDevicePixelRatio)
      // Decode at the file's own size. The canvas scales it, so the mobile
      // toolbar changing the viewport does not throw the decoded frames away.
      return {
        previewWidth: sourceWidth,
        previewHeight: sourceHeight,
        sharpWidth: sourceWidth,
        sharpHeight: sourceHeight,
        canvasWidth: Math.max(1, Math.round(viewWidth * pixelRatio)),
        canvasHeight: Math.max(1, Math.round(viewHeight * pixelRatio)),
      }
    }

    function sharpNeeded() {
      return sharpWidth > decodeWidth || sharpHeight > decodeHeight
    }

    function loadOrder() {
      if (!motionAllowed) return [0]

      const origin = Math.round(shown)
      const goal = Math.round(target)
      const direction = goal === origin ? 1 : Math.sign(goal - origin)
      const ordered: number[] = []
      const seen = new Set<number>()

      const push = (index: number) => {
        if (index < 0 || index > lastFrame || seen.has(index)) return
        seen.add(index)
        ordered.push(index)
      }

      push(Math.floor(shown))
      push(Math.ceil(shown))
      for (let step = 1; step <= lastFrame; step += 1) {
        push(origin + direction * step)
      }
      for (let step = 1; step <= lastFrame; step += 1) {
        push(origin - direction * step)
      }
      return ordered
    }

    function trimCache() {
      const keep = new Set<number>()
      const origin = Math.floor(shown)
      for (let index = origin - previewBehind; index <= origin + previewAhead; index += 1) {
        if (index >= 0 && index <= lastFrame) keep.add(index)
      }
      for (const [index, entry] of cache) {
        const stale = entry.width !== decodeWidth || entry.height !== decodeHeight
        if (!stale && keep.has(index)) continue
        entry.bitmap.close()
        cache.delete(index)
        cacheVersion += 1
      }
    }

    function sharpKeep() {
      const origin = Math.floor(shown)
      const goal = Math.round(target)
      const direction = goal === origin ? 1 : Math.sign(goal - origin)
      const keep = new Set<number>()

      const push = (index: number) => {
        if (index < 0 || index > lastFrame) return
        keep.add(index)
      }

      push(origin)
      push(Math.ceil(shown))
      for (let step = 1; step <= sharpAhead; step += 1) push(origin + direction * step)
      for (let step = 1; step <= sharpBehind; step += 1) push(origin - direction * step)
      return keep
    }

    function trimSharp() {
      if (!sharpNeeded()) {
        if (sharpCache.size === 0) return
        for (const entry of sharpCache.values()) entry.bitmap.close()
        sharpCache.clear()
        cacheVersion += 1
        return
      }

      const keep = sharpKeep()
      for (const [index, entry] of sharpCache) {
        const stale = entry.width !== sharpWidth || entry.height !== sharpHeight
        if (!stale && keep.has(index)) continue
        entry.bitmap.close()
        sharpCache.delete(index)
        cacheVersion += 1
      }
    }

    function drawCover(bitmap: ImageBitmap, quality: 'low' | 'medium' | 'high') {
      const scale = Math.max(canvas.width / bitmap.width, canvas.height / bitmap.height)
      let cropWidth = canvas.width / scale
      let cropHeight = canvas.height / scale
      const slackX = Math.max(0, bitmap.width - cropWidth)
      const slackY = Math.max(0, bitmap.height - cropHeight)
      let originX = slackX * coverFocusX
      let originY = slackY / 2
      // A 1:1 crop should land on whole pixels. Fractional source rects
      // make the browser resample a frame that is already the right size.
      if (Math.abs(scale - 1) < 0.02) {
        originX = Math.round(originX)
        originY = Math.round(originY)
        cropWidth = Math.min(bitmap.width - originX, Math.round(cropWidth))
        cropHeight = Math.min(bitmap.height - originY, Math.round(cropHeight))
      }
      context.imageSmoothingQuality = quality
      context.drawImage(
        bitmap,
        originX,
        originY,
        cropWidth,
        cropHeight,
        0,
        0,
        canvas.width,
        canvas.height,
      )
    }

    function previewBitmap(index: number) {
      const entry = cache.get(index)
      if (entry === undefined || entry.width !== decodeWidth || entry.height !== decodeHeight) {
        return undefined
      }
      return entry.bitmap
    }

    function sharpBitmap(index: number) {
      const entry = sharpCache.get(index)
      if (entry === undefined || entry.width !== sharpWidth || entry.height !== sharpHeight) {
        return undefined
      }
      return entry.bitmap
    }

    function nearestBitmap(position: number) {
      let best: ImageBitmap | null = null
      let bestDistance = Infinity
      let bestSharp = false

      const consider = (index: number, bitmap: ImageBitmap, sharp: boolean) => {
        const distance = Math.abs(index - position)
        if (distance < bestDistance || (distance === bestDistance && sharp && !bestSharp)) {
          best = bitmap
          bestDistance = distance
          bestSharp = sharp
        }
      }

      for (const [index, entry] of cache) consider(index, entry.bitmap, false)
      for (const [index, entry] of sharpCache) {
        if (entry.width !== sharpWidth || entry.height !== sharpHeight) continue
        consider(index, entry.bitmap, true)
      }
      return best
    }

    function paint() {
      // Scrolling draws one frame. A still desktop view can blend the two
      // neighboring frames; phones always draw one so the canvas stays cheap.
      const position = Math.abs(target - shown) < 0.05 ? Math.round(shown) : shown
      const lower = Math.floor(position)
      const upper = Math.ceil(position)
      const restingQuality = compactSequence ? 'medium' : 'high'
      context.globalAlpha = 1

      if (compactSequence || isScrolling) {
        const index = clamp(Math.round(position), 0, lastFrame)
        const bitmap = previewBitmap(index) ?? sharpBitmap(index) ?? nearestBitmap(shown)
        if (!bitmap) return false
        drawCover(bitmap, isScrolling ? 'medium' : restingQuality)
      } else if (lower !== upper) {
        const lowerBitmap = sharpBitmap(lower) ?? previewBitmap(lower)
        const upperBitmap = sharpBitmap(upper) ?? previewBitmap(upper)
        if (lowerBitmap && upperBitmap) {
          drawCover(lowerBitmap, restingQuality)
          context.globalAlpha = shown - lower
          drawCover(upperBitmap, restingQuality)
          context.globalAlpha = 1
        } else {
          const bitmap = lowerBitmap ?? upperBitmap ?? nearestBitmap(shown)
          if (!bitmap) return false
          drawCover(bitmap, restingQuality)
        }
      } else {
        const bitmap = sharpBitmap(lower) ?? previewBitmap(lower) ?? nearestBitmap(shown)
        if (!bitmap) return false
        drawCover(bitmap, restingQuality)
      }

      canvas.classList.toggle('is-ready', true)
      paintedVersion = cacheVersion
      if (!hasReportedFirstFrame) {
        hasReportedFirstFrame = true
        onFirstFrameReady()
      }
      return true
    }

    async function loadFrame(
      index: number,
      signal: AbortSignal,
      width: number,
      height: number,
    ) {
      const response = await fetch(frameUrls[index], { signal })
      if (!response.ok) {
        throw new Error(`Frame ${index + 1} request failed: ${response.status}`)
      }

      const blob = await response.blob()
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError')

      if (width === sourceWidth && height === sourceHeight) {
        return await createImageBitmap(blob)
      }

      try {
        return await createImageBitmap(blob, {
          resizeWidth: width,
          resizeHeight: height,
          resizeQuality: 'medium',
        })
      } catch {
        return await createImageBitmap(blob)
      }
    }

    function loadTasks() {
      const tasks: { index: number; tier: 'preview' | 'sharp' }[] = []
      const seen = new Set<string>()

      const push = (index: number, tier: 'preview' | 'sharp') => {
        if (tier === 'sharp' && !sharpNeeded()) return
        if (index < 0 || index > lastFrame) return
        const key = `${tier}:${index}`
        if (seen.has(key)) return
        seen.add(key)
        tasks.push({ index, tier })
      }

      for (const index of loadOrder()) {
        if (!isFresh(index) && !failed.has(index)) {
          push(index, 'preview')
          break
        }
      }

      const nearbyReady = loadOrder()
        .slice(0, 10)
        .every((index) => isFresh(index) || failed.has(index))
      const previewComplete = loadOrder().every((index) => isFresh(index) || failed.has(index))
      const settling = !isScrolling && Math.abs(target - shown) < 0.75
      if (nearbyReady && (settling || previewComplete)) {
        for (const index of sharpKeep()) push(index, 'sharp')
      }

      for (const index of loadOrder().slice(0, previewBehind + previewAhead + 1)) {
        push(index, 'preview')
      }
      return tasks
    }

    function pumpLoads() {
      if (disposed || decodeWidth === 0) return
      trimSharp()

      const previewComplete = loadOrder().every((index) => isFresh(index) || failed.has(index))
      let sharpSlotUsed = [...loading.keys()].some((key) => key.startsWith('sharp:'))

      for (const task of loadTasks()) {
        if (loading.size >= maxConcurrentLoads) return
        const key = `${task.tier}:${task.index}`
        const ready = task.tier === 'sharp'
          ? sharpBitmap(task.index) !== undefined || sharpFailed.has(task.index)
          : isFresh(task.index) || failed.has(task.index)
        if (ready || loading.has(key)) continue
        // One full-size decode at a time until every preview frame is cached,
        // so the frames that keep scrolling smooth are not stuck behind them.
        if (task.tier === 'sharp' && !previewComplete) {
          if (sharpSlotUsed) continue
          sharpSlotUsed = true
        }

        const controller = new AbortController()
        const loadGeneration = generation
        const width = task.tier === 'sharp' ? sharpWidth : decodeWidth
        const height = task.tier === 'sharp' ? sharpHeight : decodeHeight
        loading.set(key, controller)

        void loadFrame(task.index, controller.signal, width, height)
          .then((bitmap) => {
            if (
              disposed ||
              loadGeneration !== generation ||
              controller.signal.aborted ||
              width !== (task.tier === 'sharp' ? sharpWidth : decodeWidth) ||
              height !== (task.tier === 'sharp' ? sharpHeight : decodeHeight)
            ) {
              bitmap.close()
              return
            }

            const store = task.tier === 'sharp' ? sharpCache : cache
            const previous = store.get(task.index)
            store.set(task.index, { bitmap, width, height })
            previous?.bitmap.close()
            cacheVersion += 1
            trimCache()
            trimSharp()
            scheduleFrame()
          })
          .catch((error: unknown) => {
            if (controller.signal.aborted || loadGeneration !== generation) return
            if (task.tier === 'sharp') {
              sharpFailed.add(task.index)
              return
            }
            failed.add(task.index)
            console.error(`Unable to load video frame ${task.index + 1}.`, error)
          })
          .finally(() => {
            if (loading.get(key) === controller) loading.delete(key)
            pumpLoads()
          })
      }
    }

    function furthestReachable(from: number, to: number) {
      const goal = clamp(to, 0, lastFrame)
      if (goal === from) return goal

      if (goal > from) {
        let cursor = Math.floor(from)
        if (!canTravelThrough(cursor)) return from

        const destination = Math.floor(goal)
        while (cursor < destination) {
          if (!canTravelThrough(cursor + 1)) return cursor
          cursor += 1
        }

        if (goal > destination && !canTravelThrough(Math.ceil(goal))) {
          return Math.max(from, destination)
        }
        return goal
      }

      let cursor = Math.ceil(from)
      if (!canTravelThrough(cursor)) return from

      const destination = Math.ceil(goal)
      while (cursor > destination) {
        if (!canTravelThrough(cursor - 1)) return cursor
        cursor -= 1
      }

      if (goal < destination && !canTravelThrough(Math.floor(goal))) {
        return Math.min(from, destination)
      }
      return goal
    }

    function advance(deltaSeconds: number) {
      const goal = clamp(target, 0, lastFrame)
      const reachable = furthestReachable(shown, goal)
      const maxStep = maxScrubFramesPerSecond * deltaSeconds
      const delta = reachable - shown
      if (maxStep <= 0 || Math.abs(delta) <= maxStep) {
        shown = reachable
        return
      }
      shown += Math.sign(delta) * maxStep
    }

    function resize() {
      const next = layout()
      const canvasChanged =
        Math.abs(canvas.width - next.canvasWidth) > 4 ||
        Math.abs(canvas.height - next.canvasHeight) > 4
      const previewChanged =
        next.previewWidth !== decodeWidth || next.previewHeight !== decodeHeight
      const sharpChanged =
        next.sharpWidth !== sharpWidth || next.sharpHeight !== sharpHeight

      if (!canvasChanged && !previewChanged && !sharpChanged) return

      if (canvasChanged) {
        canvas.width = next.canvasWidth
        canvas.height = next.canvasHeight
        context.imageSmoothingEnabled = true
        context.imageSmoothingQuality = 'high'
      }

      if (previewChanged || sharpChanged) {
        generation += 1
        decodeWidth = next.previewWidth
        decodeHeight = next.previewHeight
        sharpWidth = next.sharpWidth
        sharpHeight = next.sharpHeight
        failed.clear()
        sharpFailed.clear()
        for (const controller of loading.values()) controller.abort()
        loading.clear()
        pumpLoads()
      }

      trimCache()
      trimSharp()
      paint()
    }

    function scheduleResize() {
      if (resizeRequest !== null) return
      resizeRequest = window.requestAnimationFrame(() => {
        resizeRequest = null
        if (!disposed) resize()
      })
    }

    // Pin progress covers the pinned scroll. The exit covers the viewport of
    // scroll that carries the section off the top. Both feed one playhead, so
    // the frames keep moving while the picture scales away.
    function playhead() {
      const height = section.offsetHeight || window.innerHeight
      const lifted = Math.max(0, -section.getBoundingClientRect().top)
      const exit = Math.min(1, lifted / height)
      const progress = (pinProgress * pinScreens + exit) / (pinScreens + 1)
      return { lifted, scale: 1 - exit, frame: progress * lastFrame }
    }

    let lastFrameTime = performance.now()
    let isScrolling = false
    let lastTarget = target
    let lastScrollActivity = lastFrameTime
    let loopRunning = false
    let pinTrigger: ScrollTrigger | null = null

    function applyPose(pose: { lifted: number; scale: number }) {
      // Shrinking the picture on a phone uncovers the white section behind it.
      if (compactSequence || pose.lifted < 1) {
        if (canvas.style.transform) {
          canvas.style.transform = ''
          canvas.style.opacity = ''
        }
        return
      }
      canvas.style.transform = `scale(${pose.scale})`
      canvas.style.opacity = String(pose.scale)
    }

    function scheduleFrame() {
      if (disposed || loopRunning) return
      loopRunning = true
      lastFrameTime = performance.now()
      paintRequest = window.requestAnimationFrame(onFrame)
    }

    function syncPlayhead() {
      if (disposed || !motionAllowed || pinTrigger === null) return
      pinProgress = pinTrigger.progress
      const pose = playhead()
      target = pose.frame
      applyPose(pose)
      if (Math.abs(target - lastTarget) > 0.0001) {
        isScrolling = true
        lastScrollActivity = performance.now()
        lastTarget = target
      }
      scheduleFrame()
    }

    function onFrame(now: number) {
      if (disposed) return
      let settled = false
      if (isScrolling && now - lastScrollActivity > 140) {
        isScrolling = false
        settled = true
        pumpLoads()
      }
      const previous = shown
      const previousFrame = Math.floor(previous)
      advance(Math.min(Math.max(now - lastFrameTime, 0) / 1000, 0.05))
      lastFrameTime = now
      if (Math.floor(shown) !== previousFrame) pumpLoads()
      if (settled || shown !== previous || cacheVersion !== paintedVersion) paint()

      const canAdvance = Math.abs(furthestReachable(shown, target) - shown) > 0.001
      if (canAdvance || isScrolling) {
        paintRequest = window.requestAnimationFrame(onFrame)
        return
      }
      loopRunning = false
      paintRequest = null
    }

    resize()
    const observer = new ResizeObserver(scheduleResize)
    observer.observe(section)

    // Safari stops a fixed pin at the top of its bottom toolbar and fills
    // the rest with a flat color. On a phone the section is held inside a
    // taller track instead, so Safari paints the frame under the toolbar.
    const track = compactSequence ? section.parentElement : null
    // Safari runs the hold on its scrolling thread only while the keyframes
    // stay fixed numbers. Rewriting them mid-scroll drops it back to the
    // main thread, where a busy frame decode lets the picture slip.
    const holdStyle = track instanceof HTMLElement ? document.createElement('style') : null
    if (holdStyle) document.head.appendChild(holdStyle)
    let holdDistance = 0
    function sizeTrack() {
      if (!(track instanceof HTMLElement)) return
      const height = `${section.offsetHeight + holdDistance}px`
      if (track.style.height !== height) track.style.height = height
    }
    function measureHold() {
      if (!(track instanceof HTMLElement) || !holdStyle) return
      const distance = pinDistance()
      if (distance !== holdDistance) {
        holdDistance = distance
        track.style.setProperty('--hero-pin', `${distance}px`)
        holdStyle.textContent =
          `@keyframes hero-hold{from{transform:translate3d(0,0,0)}` +
          `to{transform:translate3d(0,${distance}px,0)}}`
      }
      sizeTrack()
    }
    measureHold()
    ScrollTrigger.addEventListener('refreshInit', measureHold)
    const trackObserver = new ResizeObserver(sizeTrack)
    if (track instanceof HTMLElement) trackObserver.observe(section)

    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      motionAllowed = true
      pinTrigger = ScrollTrigger.create({
        trigger: track instanceof HTMLElement ? track : section,
        start: 'top top',
        end: () => `+=${pinDistance()}`,
        pin: track instanceof HTMLElement ? false : section,
        invalidateOnRefresh: true,
      })
      const spacer = section.parentElement
      const scrubTrigger = ScrollTrigger.create({
        trigger: spacer instanceof HTMLElement ? spacer : section,
        start: 'top top',
        end: () => `+=${pinDistance() + window.innerHeight}`,
        invalidateOnRefresh: true,
        onRefresh: syncPlayhead,
        onUpdate: syncPlayhead,
      })
      pinProgress = pinTrigger.progress
      target = playhead().frame
      shown = target
      lastTarget = target
      applyPose(playhead())
      pumpLoads()
      scheduleFrame()

      return () => {
        motionAllowed = false
        pinProgress = 0
        target = 0
        shown = 0
        isScrolling = false
        canvas.style.transform = ''
        canvas.style.opacity = ''
        scrubTrigger.kill()
        pinTrigger?.kill()
        pinTrigger = null
      }
    })

    return () => {
      disposed = true
      media.revert()
      observer.disconnect()
      trackObserver.disconnect()
      ScrollTrigger.removeEventListener('refreshInit', measureHold)
      holdStyle?.remove()
      for (const controller of loading.values()) controller.abort()
      for (const entry of cache.values()) entry.bitmap.close()
      for (const entry of sharpCache.values()) entry.bitmap.close()
      cache.clear()
      sharpCache.clear()
      if (paintRequest !== null) window.cancelAnimationFrame(paintRequest)
      if (resizeRequest !== null) window.cancelAnimationFrame(resizeRequest)
    }
  }, [onFirstFrameReady])

  const sequence = (
    <section
      ref={sectionRef}
      id="home"
      className="scroll-sequence"
      aria-label="Home"
    >
      <canvas ref={canvasRef} aria-hidden="true" />
    </section>
  )

  if (!compactSequence) return sequence
  return <div className="scroll-sequence-track">{sequence}</div>
}

export default ScrollFrameSequence
