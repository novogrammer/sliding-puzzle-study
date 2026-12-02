import chroma from 'chroma-js'

const PERIOD_MS = 2_000
const LIGHTNESS = 0.77
const CHROMA = 0.11

/** OKLCHのL・Cを固定し、Hを0°から2秒で一周させる。Phaser用のRGB整数を返す。 */
export function rainbowColor(elapsedMs: number): number {
  const phase = ((elapsedMs % PERIOD_MS) + PERIOD_MS) % PERIOD_MS / PERIOD_MS
  const [red, green, blue] = chroma.oklch(LIGHTNESS, CHROMA, phase * 360).rgb()
  return (red << 16) | (green << 8) | blue
}
