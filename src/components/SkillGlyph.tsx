import { useLayoutEffect, useRef } from 'react'
import type { IconType } from 'react-icons'

const containedSkills = new Set(['Express.js', 'AWS', 'Tailwind CSS'])

export function usesContainedGlyph(name: string) {
  return containedSkills.has(name)
}

export default function SkillGlyph({
  icon: Icon,
  contained = false,
}: {
  icon: IconType
  contained?: boolean
}) {
  const ref = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const svg = ref.current?.querySelector('svg')
    if (!svg || contained) return

    const box = svg.getBBox()
    if (box.width <= 0 || box.height <= 0) return

    const stroke = Number(svg.getAttribute('stroke-width') || 0)
    const stroked = svg.getAttribute('fill') === 'none' && stroke > 0
    const pad = stroked ? stroke / 2 + 0.35 : 0.2
    const x = box.x - pad
    const y = box.y - pad
    const width = box.width + pad * 2
    const height = box.height + pad * 2

    svg.setAttribute('viewBox', `${x} ${y} ${width} ${height}`)
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet')
    svg.removeAttribute('width')
    svg.removeAttribute('height')
  }, [Icon, contained])

  return (
    <span ref={ref} className={contained ? 'skill-glyph skill-glyph--contained' : 'skill-glyph'}>
      <Icon aria-hidden="true" />
    </span>
  )
}
