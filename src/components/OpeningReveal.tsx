import { useLayoutEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

const introBaseViewportWidth = 1440
const introSliceCount = 10
const introSliceWidth = introBaseViewportWidth / introSliceCount

export function OpeningReveal() {
  const [isComplete, setIsComplete] = useState(false)
  const [sliceLayout, setSliceLayout] = useState({
    count: introSliceCount,
    width: introSliceWidth,
  })
  const prefersReducedMotion = useReducedMotion()

  useLayoutEffect(() => {
    const updateSliceCount = () => {
      const viewportWidth = Math.max(1, document.documentElement.clientWidth)
      const count = Math.max(1, Math.round(viewportWidth / introSliceWidth))

      setSliceLayout({
        count,
        width: viewportWidth / count,
      })
    }

    updateSliceCount()
    window.addEventListener('resize', updateSliceCount)

    return () => window.removeEventListener('resize', updateSliceCount)
  }, [])

  if (isComplete || prefersReducedMotion) return null

  return (
    <div className="opening-reveal" aria-hidden="true">
      {Array.from({ length: sliceLayout.count }, (_, index) => (
        <motion.div
          key={index}
          className="opening-reveal__slice"
          initial={{ y: '0%' }}
          animate={{ y: '-100%' }}
          transition={{
            type: 'spring',
            duration: 1.5,
            bounce: 0,
            delay: index * 0.1,
          }}
          onAnimationComplete={() => {
            if (index === sliceLayout.count - 1) setIsComplete(true)
          }}
          style={{
            width: sliceLayout.width,
            flex: `0 0 ${sliceLayout.width}px`,
          }}
        />
      ))}
    </div>
  )
}
