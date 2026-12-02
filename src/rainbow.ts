const PERIOD_MS = 2_000
const LIGHTNESS = 0.77
const CHROMA = 0.11

function toByte(linear: number): number {
  const srgb = linear <= 0.0031308
    ? 12.92 * linear
    : 1.055 * linear ** (1 / 2.4) - 0.055
  return Math.round(Math.min(1, Math.max(0, srgb)) * 255)
}

/** OKLCHのL・Cを固定し、Hを0°から2秒で一周させる。Phaser用のRGB整数を返す。 */
export function rainbowColor(elapsedMs: number): number {
  const phase = ((elapsedMs % PERIOD_MS) + PERIOD_MS) % PERIOD_MS / PERIOD_MS
  const angle = phase * Math.PI * 2
  const a = CHROMA * Math.cos(angle)
  const b = CHROMA * Math.sin(angle)

  // OKLCH → Oklab → linear sRGB → sRGB
  const l = (LIGHTNESS + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (LIGHTNESS - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (LIGHTNESS - 0.0894841775 * a - 1.2914855480 * b) ** 3
  const red = toByte(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)
  const green = toByte(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)
  const blue = toByte(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)
  return (red << 16) | (green << 8) | blue
}
