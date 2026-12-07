const padding = 120
const maxParticles = 30000
const frameScale = 1000 / 60
const sessions = new WeakMap<HTMLCanvasElement, { stop: () => void }>()

const settings = {
  density: 10,
  coverage: 0.95,
  softness: 0.9,
  radius: 45,
  strength: 1.5,
  returnSpeed: 0.11,
  smoothness: 0.88,
}

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  tx: number
  ty: number
  moving: boolean
  seed: number
}

type Stamp = {
  canvas: HTMLCanvasElement
  size: number
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function makeStamp(size: number, color: string, blur: number, dpr: number): Stamp {
  const pad = Math.ceil(blur * 3) + 1
  const css = Math.max(1, Math.ceil(size + pad * 2))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(css * dpr))
  canvas.height = canvas.width
  const context = canvas.getContext('2d')
  if (!context) return { canvas, size: css }

  context.setTransform(dpr, 0, 0, dpr, 0, 0)
  if (blur > 0) context.filter = `blur(${blur}px)`
  context.fillStyle = color
  const center = css / 2
  const half = size / 2
  const radius = Math.min(half, size * 0.16)
  context.beginPath()
  context.roundRect(center - half, center - half, size, size, radius)
  context.fill()
  return { canvas, size: css }
}

function readColor(label: HTMLElement) {
  const probe = document.createElement('span')
  probe.style.color = getComputedStyle(label).color
  return probe.style.color || '#f7f4ef'
}

function readShadow(style: CSSStyleDeclaration) {
  const shadow = style.textShadow
  if (!shadow || shadow === 'none') return null
  const offsets = shadow.match(/(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px/)
  const color = shadow.match(/rgba?\([^)]+\)/)
  if (!offsets || !color) return null
  return {
    x: Number.parseFloat(offsets[1]),
    y: Number.parseFloat(offsets[2]),
    blur: Number.parseFloat(offsets[3]),
    color: color[0],
  }
}

function textOrigin(host: HTMLElement, label: HTMLElement) {
  const marker = document.createElement('span')
  marker.ariaHidden = 'true'
  marker.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline;pointer-events:none;'
  label.appendChild(marker)
  const hostRect = host.getBoundingClientRect()
  const labelRect = label.getBoundingClientRect()
  const markerRect = marker.getBoundingClientRect()
  label.removeChild(marker)
  const scaleX = hostRect.width / host.offsetWidth || 1
  const scaleY = hostRect.height / host.offsetHeight || 1
  return {
    x: (labelRect.left - hostRect.left) / scaleX,
    baseline: (markerRect.top - hostRect.top) / scaleY,
  }
}

export function startParticleText(host: HTMLElement, label: HTMLElement, canvas: HTMLCanvasElement) {
  sessions.get(canvas)?.stop()

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  if (reducedMotion.matches) return { stop() {} }

  const context = canvas.getContext('2d')
  if (!context) return { stop() {} }

  const pointer = { x: 0, y: 0, inside: false }

  function settled() {
    return host.dataset.settled === 'true'
  }
  const smoothed = { x: 0, y: 0, ready: false }
  let particles: Particle[] = []
  let step = 2
  let width = 0
  let height = 0
  let fontSize = 16
  let dpr = 2
  let textImage: HTMLCanvasElement | null = null
  let bleed = 0
  let layoutKey = ''
  let particleStamp: Stamp | null = null
  let eraserStamp: Stamp | null = null
  let stampKey = ''
  let movingCount = 0
  let idle = false
  let lastTime = 0
  let frame = 0

  function rebuildStamps() {
    const size = Math.max(1, step * settings.coverage)
    const softness = clamp(settings.softness, 0, 2.5)
    const color = readColor(label)
    const key = `${size.toFixed(2)}|${softness.toFixed(2)}|${color}|${dpr}`
    if (key === stampKey && particleStamp && eraserStamp) return
    const blur = Math.max(0.4, size * 0.16 * softness)
    particleStamp = makeStamp(size, color, blur, dpr)
    const eraserSize = Math.max(step * 1.9, size + Math.max(3, size * 0.6))
    const eraserBlur = Math.max(0.5, size * 0.16 * softness)
    eraserStamp = makeStamp(eraserSize, '#000', eraserBlur, dpr)
    stampKey = key
  }

  function canvasFont(style: CSSStyleDeclaration) {
    return `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  }

  function paintLine(target: CanvasRenderingContext2D, text: string, originX: number, originY: number, color: string, shadow: ReturnType<typeof readShadow>) {
    const style = getComputedStyle(label)
    target.font = canvasFont(style)
    target.letterSpacing = style.letterSpacing
    target.textAlign = 'left'
    target.textBaseline = 'alphabetic'
    target.fillStyle = color
    if (shadow) {
      target.shadowColor = shadow.color
      target.shadowOffsetX = shadow.x
      target.shadowOffsetY = shadow.y
      target.shadowBlur = shadow.blur
    } else {
      target.shadowColor = 'transparent'
      target.shadowBlur = 0
    }
    target.fillText(text, originX, originY)
  }

  function rebuild() {
    const nextWidth = Math.max(0, host.offsetWidth)
    const nextHeight = Math.max(0, host.offsetHeight)
    const text = label.textContent ?? ''
    const style = getComputedStyle(label)
    const nextKey = `${nextWidth}x${nextHeight}|${style.font}|${style.letterSpacing}|${style.color}|${style.textShadow}`
    if (nextWidth < 2 || nextHeight < 2 || text.length === 0) {
      particles = []
      layoutKey = ''
      return
    }
    if (nextKey === layoutKey && particles.length > 0 && textImage) return

    dpr = 2
    width = nextWidth
    height = nextHeight
    fontSize = Number.parseFloat(style.fontSize) || 16
    const shadow = readShadow(style)
    bleed = Math.ceil(fontSize * 0.55 + (shadow?.blur ?? 0) + Math.abs(shadow?.y ?? 0) + 8)
    const origin = textOrigin(host, label)
    canvas.width = Math.floor((width + padding * 2) * dpr)
    canvas.height = Math.floor((height + padding * 2) * dpr)

    const sampleWidth = width + bleed * 2
    const sampleHeight = height + bleed * 2
    const sample = document.createElement('canvas')
    sample.width = sampleWidth
    sample.height = sampleHeight
    const sampleContext = sample.getContext('2d', { willReadFrequently: true })
    if (!sampleContext) return

    sampleContext.clearRect(0, 0, sampleWidth, sampleHeight)
    paintLine(sampleContext, text, origin.x + bleed, origin.baseline + bleed, '#000', null)

    const pixels = sampleContext.getImageData(0, 0, sampleWidth, sampleHeight).data
    const collect = (gap: number) => {
      const points: { x: number; y: number }[] = []
      for (let y = 0; y < sampleHeight; y += gap) {
        const rowEnd = Math.min(y + gap, sampleHeight)
        for (let x = 0; x < sampleWidth; x += gap) {
          const columnEnd = Math.min(x + gap, sampleWidth)
          let hit = false
          for (let row = y; row < rowEnd && !hit; row += 1) {
            const rowStart = row * sampleWidth
            for (let column = x; column < columnEnd; column += 1) {
              if (pixels[(rowStart + column) * 4 + 3] > 64) {
                points.push({ x: column - bleed, y: row - bleed })
                hit = true
                break
              }
            }
          }
        }
      }
      return points
    }

    let gap = Math.max(2, 11 - clamp(settings.density, 1, 10))
    let points = collect(gap)
    while (points.length > maxParticles && gap < 48) {
      gap += 1
      points = collect(gap)
    }
    step = gap

    const previous = particles
    particles = points.map((point, index) => ({
      x: point.x,
      y: point.y,
      vx: 0,
      vy: 0,
      tx: point.x,
      ty: point.y,
      moving: false,
      seed: previous[index]?.seed ?? Math.random(),
    }))
    movingCount = 0
    stampKey = ''
    layoutKey = nextKey
    textImage = document.createElement('canvas')
    textImage.width = Math.max(1, Math.floor(sampleWidth * dpr))
    textImage.height = Math.max(1, Math.floor(sampleHeight * dpr))
    const textContext = textImage.getContext('2d')
    if (textContext) {
      textContext.setTransform(dpr, 0, 0, dpr, 0, 0)
      paintLine(textContext, text, origin.x + bleed, origin.baseline + bleed, readColor(label), shadow)
    }
    rebuildStamps()
    idle = false
  }

  function draw(now: number) {
    let delta = lastTime ? (now - lastTime) / frameScale : 1
    lastTime = now
    if (!Number.isFinite(delta) || delta <= 0) delta = 1
    delta = clamp(delta, 0.25, 2.5)

    if (settled()) pointer.inside = false
    if (!pointer.inside && movingCount === 0 && idle) return

    rebuildStamps()
    const radius = Math.min(48, Math.max(16, fontSize * 0.33))
    const force = settings.strength * 4
    const damping = settings.smoothness ** delta
    const spring = clamp(1.4 / Math.max(0.01, settings.returnSpeed), 5, 130)

    if (!smoothed.ready) {
      smoothed.x = pointer.x
      smoothed.y = pointer.y
      smoothed.ready = true
    }
    if (pointer.inside) {
      const follow = Math.min(1, 0.75 * delta)
      smoothed.x += (pointer.x - smoothed.x) * follow
      smoothed.y += (pointer.y - smoothed.y) * follow
    } else {
      smoothed.x = pointer.x
      smoothed.y = pointer.y
    }

    const active: Particle[] = []
    for (const particle of particles) {
      const dx = particle.x - smoothed.x
      const dy = particle.y - smoothed.y
      const influence = radius * (0.55 + 0.75 * particle.seed)
      const hit = pointer.inside && dx * dx + dy * dy < influence * influence
      if (!particle.moving && !hit) continue

      if (hit) {
        const distance = Math.hypot(dx, dy) || 0.001
        const falloff = 1 - distance / influence
        const push = falloff * falloff * force
        const ax = (particle.tx - particle.x) * settings.returnSpeed + (dx / distance) * push
        const ay = (particle.ty - particle.y) * settings.returnSpeed + (dy / distance) * push
        particle.moving = true
        particle.vx = (particle.vx + ax * delta) * damping
        particle.vy = (particle.vy + ay * delta) * damping
        particle.x += particle.vx * delta
        particle.y += particle.vy * delta
        active.push(particle)
        continue
      }

      const stiffness = 2 / (spring * (0.8 + 0.4 * particle.seed))
      const springDt = stiffness * delta
      const decay = 1 / (1 + springDt + 0.48 * springDt * springDt + 0.235 * springDt * springDt * springDt)
      const offsetX = particle.x - particle.tx
      const impulseX = (particle.vx + stiffness * offsetX) * delta
      particle.vx = (particle.vx - stiffness * impulseX) * decay
      particle.x = particle.tx + (offsetX + impulseX) * decay
      const offsetY = particle.y - particle.ty
      const impulseY = (particle.vy + stiffness * offsetY) * delta
      particle.vy = (particle.vy - stiffness * impulseY) * decay
      particle.y = particle.ty + (offsetY + impulseY) * decay
      const leftX = particle.tx - particle.x
      const leftY = particle.ty - particle.y
      if (leftX * leftX + leftY * leftY < 0.25 && particle.vx * particle.vx + particle.vy * particle.vy < 0.16) {
        particle.x = particle.tx
        particle.y = particle.ty
        particle.vx = 0
        particle.vy = 0
        particle.moving = false
      } else {
        active.push(particle)
      }
    }

    movingCount = active.length
    context.setTransform(dpr, 0, 0, dpr, padding * dpr, padding * dpr)
    context.clearRect(-padding, -padding, width + padding * 2, height + padding * 2)

    if (movingCount > 0 && textImage && particleStamp && eraserStamp) {
      context.drawImage(textImage, -bleed, -bleed, width + bleed * 2, height + bleed * 2)
      const minimumShift = step * 0.55
      const minimumShiftSquared = minimumShift * minimumShift
      context.globalCompositeOperation = 'destination-out'
      const eraserHalf = eraserStamp.size / 2
      for (const particle of active) {
        const shiftX = particle.x - particle.tx
        const shiftY = particle.y - particle.ty
        if (shiftX * shiftX + shiftY * shiftY < minimumShiftSquared) continue
        context.drawImage(
          eraserStamp.canvas,
          particle.tx - eraserHalf,
          particle.ty - eraserHalf,
          eraserStamp.size,
          eraserStamp.size,
        )
      }
      context.globalCompositeOperation = 'source-over'
      const particleHalf = particleStamp.size / 2
      for (const particle of active) {
        const shiftX = particle.x - particle.tx
        const shiftY = particle.y - particle.ty
        if (shiftX * shiftX + shiftY * shiftY < minimumShiftSquared) continue
        context.drawImage(
          particleStamp.canvas,
          particle.x - particleHalf,
          particle.y - particleHalf,
          particleStamp.size,
          particleStamp.size,
        )
      }
    }

    const dispersed = movingCount > 0
    const nextOpacity = dispersed ? '0' : '1'
    if (label.style.opacity !== nextOpacity) label.style.opacity = nextOpacity
    idle = !pointer.inside && movingCount === 0
  }

  function onPointerMove(event: PointerEvent) {
    if (settled()) {
      pointer.inside = false
      return
    }
    const rect = host.getBoundingClientRect()
    const pad = fontSize * 0.35
    const overWord =
      event.clientX >= rect.left - pad &&
      event.clientX <= rect.right + pad &&
      event.clientY >= rect.top - pad &&
      event.clientY <= rect.bottom + pad
    if (!overWord) {
      pointer.inside = false
      return
    }
    const scaleX = rect.width / host.offsetWidth || 1
    const scaleY = rect.height / host.offsetHeight || 1
    pointer.x = (event.clientX - rect.left) / scaleX
    pointer.y = (event.clientY - rect.top) / scaleY
    pointer.inside = true
    idle = false
  }

  function onPointerLeave() {
    pointer.inside = false
  }

  function tick(now: number) {
    draw(now)
    frame = window.requestAnimationFrame(tick)
  }

  rebuild()
  frame = window.requestAnimationFrame(tick)
  const observer = new ResizeObserver(() => rebuild())
  observer.observe(host)
  const fontsReady = document.fonts?.ready.then(() => rebuild())
  window.addEventListener('pointermove', onPointerMove)
  document.documentElement.addEventListener('mouseleave', onPointerLeave)

  const control = {
    stop() {
      if (sessions.get(canvas) === control) sessions.delete(canvas)
      window.cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      document.documentElement.removeEventListener('mouseleave', onPointerLeave)
      host.style.pointerEvents = ''
      label.style.opacity = ''
      void fontsReady
    },
  }
  sessions.set(canvas, control)
  return control
}
