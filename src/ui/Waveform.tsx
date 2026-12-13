import { useEffect, useRef } from 'react'
import type { Recorder } from '../audio/recorder'

/** Onda en vivo del micrófono y medidor de volumen, en ámbar. */
export function Waveform({ recorder }: { recorder: Recorder }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const meter = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let raf = 0
    const draw = () => {
      const c = canvas.current
      if (c) {
        const dpr = window.devicePixelRatio || 1
        const w = c.clientWidth * dpr, h = c.clientHeight * dpr
        if (c.width !== w) c.width = w
        if (c.height !== h) c.height = h
        const g = c.getContext('2d')
        if (g) {
          const data = recorder.waveform()
          g.clearRect(0, 0, w, h)
          g.strokeStyle = '#F2B53A'
          g.lineWidth = 2 * dpr
          g.beginPath()
          for (let i = 0; i < data.length; i++) {
            const x = (i / (data.length - 1)) * w
            const y = h / 2 + data[i] * (h / 2) * 0.95
            if (i === 0) g.moveTo(x, y)
            else g.lineTo(x, y)
          }
          g.stroke()
        }
      }
      if (meter.current) meter.current.style.transform = `scaleX(${recorder.level()})`
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [recorder])

  return (
    <div className="wave">
      <canvas ref={canvas} className="wave-canvas" aria-hidden="true" />
      <div className="meter" role="presentation"><div ref={meter} className="meter-fill" /></div>
    </div>
  )
}
