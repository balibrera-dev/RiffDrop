// TensorFlow.js 3 lee `window` sin comprobar si existe (en tf.util.setTimeoutCustom),
// y dentro de un Web Worker no hay `window`. Lo apuntamos al ámbito global del worker.
const g = globalThis as unknown as { window?: unknown }
if (typeof g.window === 'undefined') g.window = globalThis
export {}
