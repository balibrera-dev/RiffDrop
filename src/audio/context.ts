let ctx: AudioContext | null = null

/** Un solo AudioContext para toda la app. Hay que llamarlo desde un toque del usuario la primera vez. */
export function getAudioContext(): AudioContext {
  if (!ctx) ctx = new AudioContext({ latencyHint: 'interactive' })
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}
