import { useEffect, useRef } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { gsap } from 'gsap'
import { pinDistance } from '../animation/smoothScroll.ts'

gsap.registerPlugin(ScrollTrigger)

const frameCount = 96
const frameRate = 24
const smoothingTimeConstant = 0.08

function requireValue<T>(value: T | null, message: string): T {
  if (value === null) throw new Error(message)
  return value
}

function ScrollVideoSequence() {
  const sectionRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const section = requireValue(
      sectionRef.current,
      'Unable to find the animated section.',
    )
    const video = requireValue(
      videoRef.current,
      'Unable to find the animated video.',
    )

    let disposed = false
    let motionAllowed = false
    let videoReady = video.readyState >= 2
    let targetFrame = 0
    let interpolatedFrame = 0
    let displayedFrame = 0
    let seekingFrame: number | null = null
    let lastTimestamp: number | null = null
    let renderRequest: number | null = null

    function scheduleRender() {
      if (disposed || !videoReady || renderRequest !== null) return
      renderRequest = window.requestAnimationFrame(renderFrame)
    }

    function renderFrame(timestamp: number) {
      renderRequest = null
      if (disposed || !videoReady) return

      const elapsedSeconds =
        lastTimestamp === null
          ? 0
          : Math.min((timestamp - lastTimestamp) / 1000, 0.05)
      lastTimestamp = timestamp

      const distance = targetFrame - interpolatedFrame
      if (Math.abs(distance) < 0.02) {
        interpolatedFrame = targetFrame
      } else {
        const interpolation = 1 - Math.exp(-elapsedSeconds / smoothingTimeConstant)
        interpolatedFrame += distance * interpolation
      }

      const desiredFrame = Math.max(
        0,
        Math.min(frameCount - 1, Math.round(interpolatedFrame)),
      )

      if (seekingFrame === null && desiredFrame !== displayedFrame) {
        seekingFrame = desiredFrame
        try {
          video.currentTime = desiredFrame / frameRate
        } catch (error) {
          seekingFrame = null
          console.error('Unable to seek the scroll-controlled video.', error)
        }
      }

      const stillCatchingUp =
        seekingFrame !== null ||
        desiredFrame !== displayedFrame ||
        Math.abs(targetFrame - interpolatedFrame) >= 0.02

      if (stillCatchingUp) {
        scheduleRender()
      } else {
        lastTimestamp = null
      }
    }

    function updateTarget(progress: number) {
      if (!motionAllowed) return
      targetFrame = Math.max(0, Math.min(1, progress)) * (frameCount - 1)
      scheduleRender()
    }

    function handleVideoReady() {
      videoReady = true
      video.pause()
      displayedFrame = Math.max(
        0,
        Math.min(frameCount - 1, Math.round(video.currentTime * frameRate)),
      )
      interpolatedFrame = displayedFrame
      scheduleRender()
    }

    function handleSeeked() {
      if (seekingFrame !== null) {
        displayedFrame = seekingFrame
        seekingFrame = null
      }
      video.pause()
      scheduleRender()
    }

    function handleVideoError() {
      videoReady = false
      console.error('Unable to load the scroll-controlled video.', video.error)
    }

    video.addEventListener('loadeddata', handleVideoReady)
    video.addEventListener('seeked', handleSeeked)
    video.addEventListener('error', handleVideoError)
    if (videoReady) handleVideoReady()

    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      motionAllowed = true
      const trigger = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: () => `+=${pinDistance()}`,
        pin: section,
        invalidateOnRefresh: true,
        onUpdate: (self) => updateTarget(self.progress),
      })
      updateTarget(trigger.progress)

      return () => {
        motionAllowed = false
        targetFrame = 0
        interpolatedFrame = 0
        scheduleRender()
        trigger.kill()
      }
    })

    return () => {
      disposed = true
      media.revert()
      video.removeEventListener('loadeddata', handleVideoReady)
      video.removeEventListener('seeked', handleSeeked)
      video.removeEventListener('error', handleVideoError)
      video.pause()
      if (renderRequest !== null) {
        window.cancelAnimationFrame(renderRequest)
      }
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      className="scroll-sequence scroll-sequence--video"
      aria-label="Scroll-controlled video sequence"
    >
      <video
        ref={videoRef}
        aria-hidden="true"
        muted
        playsInline
        preload="auto"
      >
        <source src="/japan-scroll-optimized.mp4" type="video/mp4" />
      </video>
    </section>
  )
}

export default ScrollVideoSequence
