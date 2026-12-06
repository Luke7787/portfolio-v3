import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { frameUrls } from '../animation/frameAssets.ts'
import {
  maxScrubFramesPerSecond,
  pinDistance,
  pinScreens,
} from '../animation/smoothScroll.ts'

gsap.registerPlugin(ScrollTrigger)

const sourceWidth = 3840
const sourceHeight = 2160
const maxDevicePixelRatio = 1.5
const memoryBudgetBytes = 240 * 1024 * 1024
const maxConcurrentLoads = 3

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

function ScrollFrameSequence() {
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
    let cacheVersion = 0
    let paintedVersion = -1
    let paintRequest: number | null = null
    let resizeRequest: number | null = null
    const cache = new Map<number, CachedFrame>()
    const loading = new Map<number, AbortController>()
    const failed = new Set<number>()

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
      const pixelWidth = Math.max(1, Math.round(viewWidth * pixelRatio))
      const pixelHeight = Math.max(1, Math.round(viewHeight * pixelRatio))
      const coverWidth = Math.max(
        pixelWidth,
        Math.ceil((pixelHeight * sourceWidth) / sourceHeight),
      )
      const budgetPixels = Math.floor(memoryBudgetBytes / (4 * frameUrls.length))
      const budgetWidth = Math.max(
        640,
        Math.floor(Math.sqrt((budgetPixels * sourceWidth) / sourceHeight)),
      )
      const frameWidth = Math.min(sourceWidth, coverWidth, budgetWidth)
      const frameHeight = Math.max(
        1,
        Math.round((frameWidth * sourceHeight) / sourceWidth),
      )
      const canvasScale = frameWidth / coverWidth

      return {
        frameWidth,
        frameHeight,
        canvasWidth: Math.max(1, Math.round(pixelWidth * canvasScale)),
        canvasHeight: Math.max(1, Math.round(pixelHeight * canvasScale)),
      }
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
      const visible = new Set([Math.floor(shown), Math.ceil(shown)])
      for (const [index, entry] of cache) {
        const stale = entry.width !== decodeWidth || entry.height !== decodeHeight
        if (!stale || visible.has(index)) continue
        entry.bitmap.close()
        cache.delete(index)
        cacheVersion += 1
      }
    }

    function drawCover(bitmap: ImageBitmap) {
      const scale = Math.max(canvas.width / bitmap.width, canvas.height / bitmap.height)
      const cropWidth = canvas.width / scale
      const cropHeight = canvas.height / scale
      context.drawImage(
        bitmap,
        (bitmap.width - cropWidth) / 2,
        (bitmap.height - cropHeight) / 2,
        cropWidth,
        cropHeight,
        0,
        0,
        canvas.width,
        canvas.height,
      )
    }

    function bitmapAt(index: number) {
      return cache.get(index)?.bitmap
    }

    function nearestBitmap(position: number) {
      let best: ImageBitmap | null = null
      let bestDistance = Infinity
      for (const [index, entry] of cache) {
        const distance = Math.abs(index - position)
        if (distance < bestDistance) {
          best = entry.bitmap
          bestDistance = distance
        }
      }
      return best
    }

    function paint() {
      const lower = Math.floor(shown)
      const upper = Math.ceil(shown)
      const lowerBitmap = bitmapAt(lower)
      const upperBitmap = bitmapAt(upper)
      context.globalAlpha = 1

      if (lowerBitmap && upperBitmap && lower !== upper) {
        drawCover(lowerBitmap)
        context.globalAlpha = shown - lower
        drawCover(upperBitmap)
        context.globalAlpha = 1
      } else {
        const bitmap = lowerBitmap ?? upperBitmap ?? nearestBitmap(shown)
        if (!bitmap) return false
        drawCover(bitmap)
      }

      canvas.classList.add('is-ready')
      paintedVersion = cacheVersion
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

      try {
        return await createImageBitmap(blob, {
          resizeWidth: width,
          resizeHeight: height,
          resizeQuality: 'high',
        })
      } catch {
        return await createImageBitmap(blob)
      }
    }

    function pumpLoads() {
      if (disposed || decodeWidth === 0) return

      for (const index of loadOrder()) {
        if (loading.size >= maxConcurrentLoads) return
        if (isFresh(index) || failed.has(index) || loading.has(index)) continue

        const controller = new AbortController()
        const loadGeneration = generation
        const width = decodeWidth
        const height = decodeHeight
        loading.set(index, controller)

        void loadFrame(index, controller.signal, width, height)
          .then((bitmap) => {
            if (
              disposed ||
              loadGeneration !== generation ||
              controller.signal.aborted
            ) {
              bitmap.close()
              return
            }

            const previous = cache.get(index)
            cache.set(index, { bitmap, width, height })
            previous?.bitmap.close()
            cacheVersion += 1
            trimCache()
          })
          .catch((error: unknown) => {
            if (!controller.signal.aborted && loadGeneration === generation) {
              failed.add(index)
              console.error(`Unable to load video frame ${index + 1}.`, error)
            }
          })
          .finally(() => {
            if (loading.get(index) === controller) loading.delete(index)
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
        canvas.width !== next.canvasWidth || canvas.height !== next.canvasHeight
      const decodeChanged =
        next.frameWidth !== decodeWidth || next.frameHeight !== decodeHeight

      if (!canvasChanged && !decodeChanged) return

      if (canvasChanged) {
        canvas.width = next.canvasWidth
        canvas.height = next.canvasHeight
        context.imageSmoothingEnabled = true
        context.imageSmoothingQuality = 'medium'
      }

      if (decodeChanged) {
        generation += 1
        decodeWidth = next.frameWidth
        decodeHeight = next.frameHeight
        failed.clear()
        for (const controller of loading.values()) controller.abort()
        loading.clear()
        pumpLoads()
      }

      trimCache()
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
    const onFrame = (now: number) => {
      if (disposed) return
      paintRequest = window.requestAnimationFrame(onFrame)
      if (motionAllowed) {
        const pose = playhead()
        target = pose.frame
        if (pose.lifted < 1) {
          if (canvas.style.transform) {
            canvas.style.transform = ''
            canvas.style.opacity = ''
          }
        } else {
          canvas.style.transform = `scale(${pose.scale})`
          canvas.style.opacity = String(pose.scale)
        }
      }
      const previous = shown
      const previousFrame = Math.floor(previous)
      advance(Math.min(Math.max(now - lastFrameTime, 0) / 1000, 0.05))
      lastFrameTime = now
      if (Math.floor(shown) !== previousFrame) pumpLoads()
      if (shown !== previous || cacheVersion !== paintedVersion) paint()
    }

    resize()
    const observer = new ResizeObserver(scheduleResize)
    observer.observe(section)
    paintRequest = window.requestAnimationFrame(onFrame)

    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      motionAllowed = true
      const trigger = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: () => `+=${pinDistance()}`,
        pin: section,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          pinProgress = self.progress
        },
      })
      pinProgress = trigger.progress
      target = playhead().frame
      shown = target
      pumpLoads()

      return () => {
        motionAllowed = false
        pinProgress = 0
        target = 0
        shown = 0
        canvas.style.transform = ''
        canvas.style.opacity = ''
        trigger.kill()
      }
    })

    return () => {
      disposed = true
      media.revert()
      observer.disconnect()
      for (const controller of loading.values()) controller.abort()
      for (const entry of cache.values()) entry.bitmap.close()
      cache.clear()
      if (paintRequest !== null) window.cancelAnimationFrame(paintRequest)
      if (resizeRequest !== null) window.cancelAnimationFrame(resizeRequest)
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      id="home"
      className="scroll-sequence"
      aria-label="Home"
    >
      <canvas ref={canvasRef} aria-hidden="true" />
    </section>
  )
}

export default ScrollFrameSequence
