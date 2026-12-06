import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { frameUrls } from '../animation/frameAssets.ts'

gsap.registerPlugin(ScrollTrigger)

const sourceWidth = 3840
const sourceHeight = 2160
const maxDevicePixelRatio = 1.5
const maxConcurrentLoads = 3
const maxCachedFrames = 6
const preloadAhead = 5
const maxActiveDistance = preloadAhead * 3
const scrubDuration = 0.2

function requireValue<T>(value: T | null, message: string): T {
  if (value === null) throw new Error(message)
  return value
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

    let disposed = false
    let motionAllowed = false
    let targetPosition = 0
    let direction = 1
    let lastDrawnPosition: number | null = null
    let scheduledPosition = -1
    let drawRequest: number | null = null
    let resizeRequest: number | null = null
    const cache = new Map<number, ImageBitmap>()
    const activeLoads = new Map<number, AbortController>()
    const failedFrames = new Set<number>()

    function desiredFrames() {
      const lowerFrame = Math.floor(targetPosition)
      const upperFrame = Math.ceil(targetPosition)
      const desired = [lowerFrame, upperFrame]

      if (motionAllowed) {
        const leadingFrame = direction > 0 ? upperFrame : lowerFrame
        for (let distance = 1; distance <= preloadAhead; distance += 1) {
          desired.push(leadingFrame + direction * distance)
        }
      }

      return [...new Set(desired)].filter(
        (frame) => frame >= 0 && frame < frameUrls.length,
      )
    }

    function drawBitmap(bitmap: ImageBitmap) {
      const scale = Math.max(
        canvas.width / bitmap.width,
        canvas.height / bitmap.height,
      )
      const cropWidth = canvas.width / scale
      const cropHeight = canvas.height / scale
      const cropX = (bitmap.width - cropWidth) / 2
      const cropY = (bitmap.height - cropHeight) / 2

      context.drawImage(
        bitmap,
        cropX,
        cropY,
        cropWidth,
        cropHeight,
        0,
        0,
        canvas.width,
        canvas.height,
      )
    }

    function drawFrame(position: number) {
      const lowerFrame = Math.floor(position)
      const upperFrame = Math.ceil(position)
      const lowerBitmap = cache.get(lowerFrame)
      const upperBitmap = cache.get(upperFrame)
      const bitmap = lowerBitmap ?? upperBitmap
      if (!bitmap) return

      context.globalAlpha = 1
      context.fillStyle = '#000'
      context.fillRect(0, 0, canvas.width, canvas.height)

      if (
        lowerBitmap &&
        upperBitmap &&
        lowerFrame !== upperFrame
      ) {
        drawBitmap(lowerBitmap)
        context.globalAlpha = position - lowerFrame
        drawBitmap(upperBitmap)
      } else {
        drawBitmap(bitmap)
      }

      context.globalAlpha = 1
      lastDrawnPosition = position
      canvas.classList.add('is-ready')
    }

    function scheduleDraw(position: number) {
      scheduledPosition = position
      if (drawRequest !== null) return

      drawRequest = window.requestAnimationFrame(() => {
        drawRequest = null
        const positionToDraw = scheduledPosition
        scheduledPosition = -1

        const isCurrentPosition =
          Math.abs(positionToDraw - targetPosition) < 0.001
        const isLastDrawnPosition =
          lastDrawnPosition !== null &&
          Math.abs(positionToDraw - lastDrawnPosition) < 0.001
        if (!isCurrentPosition && !isLastDrawnPosition) return

        drawFrame(positionToDraw)
      })
    }

    function trimCache() {
      while (cache.size > maxCachedFrames) {
        const protectedFrames = new Set([
          Math.floor(targetPosition),
          Math.ceil(targetPosition),
        ])
        if (lastDrawnPosition !== null) {
          protectedFrames.add(Math.floor(lastDrawnPosition))
          protectedFrames.add(Math.ceil(lastDrawnPosition))
        }

        const farthestFrame = [...cache.keys()]
          .filter((frame) => !protectedFrames.has(frame))
          .sort(
            (a, b) =>
              Math.abs(b - targetPosition) - Math.abs(a - targetPosition),
          )[0]

        if (farthestFrame === undefined) return
        cache.get(farthestFrame)?.close()
        cache.delete(farthestFrame)
      }
    }

    async function loadFrame(index: number, signal: AbortSignal) {
      const response = await fetch(frameUrls[index], { signal })
      if (!response.ok) {
        throw new Error(`Frame ${index + 1} request failed: ${response.status}`)
      }

      const responseBlob = await response.blob()
      if (signal.aborted) throw new Error('Frame request was aborted.')

      const resizeWidth = Math.min(
        sourceWidth,
        Math.max(
          canvas.width,
          Math.ceil((canvas.height * sourceWidth) / sourceHeight),
        ),
      )
      const resizeHeight = Math.min(
        sourceHeight,
        Math.round((resizeWidth * sourceHeight) / sourceWidth),
      )
      const bitmap = await createImageBitmap(responseBlob, {
        resizeWidth,
        resizeHeight,
        resizeQuality: 'high',
      })

      if (signal.aborted) {
        bitmap.close()
        throw new Error('Frame request was aborted.')
      }

      return bitmap
    }

    function pumpLoads() {
      if (disposed) return

      for (const index of desiredFrames()) {
        if (activeLoads.size >= maxConcurrentLoads) return
        if (
          cache.has(index) ||
          failedFrames.has(index) ||
          activeLoads.has(index)
        ) {
          continue
        }

        const controller = new AbortController()
        activeLoads.set(index, controller)

        void loadFrame(index, controller.signal)
          .then((bitmap) => {
            if (disposed || controller.signal.aborted) {
              bitmap.close()
              return
            }

            cache.set(index, bitmap)
            trimCache()
            if (
              index === Math.floor(targetPosition) ||
              index === Math.ceil(targetPosition)
            ) {
              scheduleDraw(targetPosition)
            }
          })
          .catch((error: unknown) => {
            if (!controller.signal.aborted) {
              failedFrames.add(index)
              console.error(`Unable to load video frame ${index + 1}.`, error)
            }
          })
          .finally(() => {
            activeLoads.delete(index)
            pumpLoads()
          })
      }
    }

    function setTargetPosition(nextPosition: number) {
      if (disposed) return

      const clampedPosition = Math.max(
        0,
        Math.min(frameUrls.length - 1, nextPosition),
      )
      if (clampedPosition !== targetPosition) {
        direction = clampedPosition > targetPosition ? 1 : -1
      }
      targetPosition = clampedPosition

      for (const [index, controller] of activeLoads) {
        const keepInitialFrame = index === 0 && !cache.has(0)
        if (
          !keepInitialFrame &&
          (!motionAllowed ||
            Math.abs(index - targetPosition) > maxActiveDistance)
        ) {
          controller.abort()
        }
      }

      if (
        cache.has(Math.floor(targetPosition)) ||
        cache.has(Math.ceil(targetPosition))
      ) {
        scheduleDraw(targetPosition)
      }
      trimCache()
      pumpLoads()
    }

    function resizeCanvas() {
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        maxDevicePixelRatio,
        sourceWidth / section.clientWidth,
        sourceHeight / section.clientHeight,
      )
      const width = Math.max(1, Math.round(section.clientWidth * ratio))
      const height = Math.max(1, Math.round(section.clientHeight * ratio))

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        context.imageSmoothingEnabled = true
        context.imageSmoothingQuality = 'high'

        const lowerFrame = Math.floor(targetPosition)
        const upperFrame = Math.ceil(targetPosition)
        const frameToRedraw =
          cache.has(lowerFrame) || cache.has(upperFrame)
            ? targetPosition
            : lastDrawnPosition
        if (frameToRedraw !== null) scheduleDraw(frameToRedraw)
      }
    }

    function handleResize() {
      if (resizeRequest !== null) return

      resizeRequest = window.requestAnimationFrame(() => {
        resizeRequest = null
        resizeCanvas()
      })
    }

    resizeCanvas()
    window.addEventListener('resize', handleResize, { passive: true })
    setTargetPosition(0)

    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      motionAllowed = true
      setTargetPosition(targetPosition)

      const playhead = { frame: targetPosition }
      gsap.to(playhead, {
        frame: frameUrls.length - 1,
        ease: 'none',
        onUpdate: () => setTargetPosition(playhead.frame),
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${Math.round(window.innerHeight * 2.5)}`,
          pin: section,
          scrub: scrubDuration,
          invalidateOnRefresh: true,
        },
      })

      return () => {
        motionAllowed = false
        setTargetPosition(0)
      }
    })

    return () => {
      disposed = true
      media.revert()
      window.removeEventListener('resize', handleResize)
      for (const controller of activeLoads.values()) controller.abort()
      for (const bitmap of cache.values()) bitmap.close()
      cache.clear()

      if (drawRequest !== null) window.cancelAnimationFrame(drawRequest)
      if (resizeRequest !== null) window.cancelAnimationFrame(resizeRequest)
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      className="scroll-sequence"
      aria-label="Scroll-controlled video frame sequence"
    >
      <canvas ref={canvasRef} aria-hidden="true" />
    </section>
  )
}

export default ScrollFrameSequence
