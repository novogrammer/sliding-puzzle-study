import assert from 'node:assert/strict'
import test from 'node:test'
import { rainbowColor } from '../src/rainbow.ts'

test('境界線の色は2秒周期で、0°から始まる', () => {
  assert.equal(rainbowColor(0), 0xee96b1)
  for (const elapsed of [0, 125, 500, 1000, 1750]) {
    assert.equal(rainbowColor(elapsed), rainbowColor(elapsed + 2000))
  }
  assert.notEqual(rainbowColor(0), rainbowColor(1000))
})

test('RGB出力をOklabに戻しても、一周を通じてLとCが指定値を保つ', () => {
  const linear = byte => {
    const value = byte / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  for (let hue = 0; hue < 360; hue += 5) {
    const rgb = rainbowColor(hue / 360 * 2000)
    const r = linear((rgb >> 16) & 255)
    const g = linear((rgb >> 8) & 255)
    const b = linear(rgb & 255)
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
    const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
    const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
    const ab = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
    // 8bit RGBへの丸め誤差を許容する。
    assert.ok(Math.abs(lightness - 0.77) < 0.002, `H=${hue}: L=${lightness}`)
    assert.ok(Math.abs(Math.hypot(a, ab) - 0.11) < 0.002, `H=${hue}: C`)
  }
})
