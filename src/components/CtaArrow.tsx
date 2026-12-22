import { useEffect } from 'react'
import { Alignment, Fit, Layout, useRive, useStateMachineInput } from '@rive-app/react-canvas'

type CtaArrowProps = {
  hovered: boolean
  reducedMotion?: boolean | null
}

function CtaArrow({ hovered, reducedMotion = false }: CtaArrowProps) {
  const { rive, RiveComponent } = useRive({
    src: '/cta-arrow.riv',
    artboard: 'arrow',
    stateMachines: 'arrow',
    autoplay: true,
    shouldDisableRiveListeners: true,
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
  })
  const hoverInput = useStateMachineInput(rive, 'arrow', 'hover')

  useEffect(() => {
    if (!hoverInput) return
    hoverInput.value = Boolean(hovered && !reducedMotion)
  }, [hovered, hoverInput, reducedMotion])

  return <RiveComponent className="contact-section__cta-rive" aria-hidden="true" />
}

export default CtaArrow
