import type Phaser from 'phaser'

// 375×600pxの基準座標。足元を原点にして、着地位置を保って伸縮する。
const X = 317
const Y = 558
const BODY_COLOR = 0x86cdb7
const FACE_COLOR = 0x253c35
const SHADOW_ALPHA = 0.16

export class Mascot {
  private readonly scene: Phaser.Scene
  private readonly body: Phaser.GameObjects.Container
  private readonly graphics: Phaser.GameObjects.Graphics
  private readonly shadow: Phaser.GameObjects.Ellipse
  private celebration: Phaser.Tweens.TweenChain | undefined
  private sway: Phaser.Tweens.Tween | undefined

  constructor(scene: Phaser.Scene) {
    this.scene = scene
    this.shadow = scene.add.ellipse(X, Y + 2, 42, 7, FACE_COLOR)
      .setAlpha(SHADOW_ALPHA).setDepth(19)
    this.graphics = scene.add.graphics()
    this.body = scene.add.container(X, Y, [this.graphics]).setDepth(20)
    // 装飾なので入力判定は付けず、盤面やHTMLボタンの操作を遮らない。
    this.drawIdle()
  }

  shuffle() {
    this.reset()
    this.drawShuffling()
    this.body.setX(X - 3).setAngle(-3)
    this.sway = this.scene.tweens.add({
      targets: this.body,
      x: X + 3,
      angle: 3,
      duration: 400,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    })
  }

  think() {
    this.reset()
    this.drawThinking()
  }

  celebrate() {
    this.reset()
    this.drawHappy()
    this.celebration = this.scene.tweens.chain({
      targets: this.body,
      tweens: [
        { scaleX: 1.14, scaleY: 0.86, duration: 90, ease: 'Sine.easeOut' },
        { y: Y - 24, scaleX: 0.92, scaleY: 1.08, duration: 180, ease: 'Quad.easeOut' },
        { y: Y, scaleX: 1.12, scaleY: 0.88, duration: 180, ease: 'Quad.easeIn' },
        { y: Y - 12, scaleX: 0.96, scaleY: 1.04, duration: 150, ease: 'Quad.easeOut' },
        { y: Y, scaleX: 1.06, scaleY: 0.94, duration: 150, ease: 'Quad.easeIn' },
        { scaleX: 1, scaleY: 1, duration: 140, ease: 'Sine.easeOut' },
      ],
      onComplete: () => { this.celebration = undefined },
    })
  }

  reset() {
    this.sway?.stop()
    this.sway = undefined
    this.celebration?.stop()
    this.celebration = undefined
    this.body.setPosition(X, Y).setScale(1).setAngle(0)
    this.drawIdle()
    this.update()
  }

  update() {
    const height = Math.max(0, Y - this.body.y)
    this.shadow.setScale(1 - height / 80).setAlpha(SHADOW_ALPHA * (1 - height / 48))
  }

  destroy() {
    this.sway?.stop()
    this.sway = undefined
    this.celebration?.stop()
    this.celebration = undefined
    this.body.destroy()
    this.shadow.destroy()
  }

  private drawIdle() {
    const graphics = this.graphics
    graphics.clear()
    graphics.fillStyle(BODY_COLOR)
    graphics.fillEllipse(-12, -3, 16, 7)
    graphics.fillEllipse(12, -3, 16, 7)
    graphics.fillEllipse(-25, -22, 10, 17)
    graphics.fillEllipse(25, -22, 10, 17)
    graphics.fillCircle(-15, -49, 9)
    graphics.fillCircle(15, -49, 9)
    graphics.fillEllipse(0, -27, 46, 50)
    graphics.fillStyle(0xc4e9dc)
    graphics.fillEllipse(-7, -41, 11, 6)
    graphics.fillStyle(0xf3a6a2)
    graphics.fillEllipse(-14, -25, 8, 5)
    graphics.fillEllipse(14, -25, 8, 5)
    graphics.fillStyle(FACE_COLOR)
    graphics.fillCircle(-9, -33, 2.5)
    graphics.fillCircle(9, -33, 2.5)
    graphics.lineStyle(2, FACE_COLOR)
    graphics.beginPath()
    graphics.arc(0, -27, 6, 0, Math.PI)
    graphics.strokePath()
  }

  private drawShuffling() {
    const graphics = this.graphics
    graphics.clear()
    graphics.fillStyle(BODY_COLOR)
    graphics.fillEllipse(-12, -3, 16, 7)
    graphics.fillEllipse(12, -3, 16, 7)
    graphics.fillEllipse(-25, -22, 10, 17)
    graphics.fillEllipse(25, -22, 10, 17)
    graphics.fillCircle(-15, -49, 9)
    graphics.fillCircle(15, -49, 9)
    graphics.fillEllipse(0, -27, 46, 50)
    graphics.fillStyle(0xc4e9dc)
    graphics.fillEllipse(-7, -41, 11, 6)
    graphics.fillStyle(0xf3a6a2)
    graphics.fillEllipse(-14, -25, 8, 5)
    graphics.fillEllipse(14, -25, 8, 5)
    graphics.fillStyle(FACE_COLOR)
    graphics.fillCircle(-11, -33, 2.5)
    graphics.fillCircle(7, -33, 2.5)
    graphics.lineStyle(2, FACE_COLOR)
    graphics.beginPath()
    graphics.arc(0, -27, 6, 0, Math.PI)
    graphics.strokePath()
  }

  private drawThinking() {
    const graphics = this.graphics
    graphics.clear()
    graphics.fillStyle(BODY_COLOR)
    graphics.fillEllipse(-12, -3, 16, 7)
    graphics.fillEllipse(12, -3, 16, 7)
    graphics.fillEllipse(-25, -22, 10, 17)
    graphics.fillCircle(-15, -51, 9)
    graphics.fillCircle(15, -47, 9)
    graphics.fillEllipse(0, -27, 46, 50)
    graphics.fillStyle(0xc4e9dc)
    graphics.fillEllipse(-7, -41, 11, 6)
    graphics.fillStyle(0xf3a6a2)
    graphics.fillEllipse(-14, -25, 8, 5)
    graphics.fillEllipse(14, -25, 8, 5)
    graphics.fillStyle(FACE_COLOR)
    graphics.fillCircle(-11, -36, 2.5)
    graphics.fillCircle(7, -32, 2.5)
    graphics.lineStyle(2, FACE_COLOR)
    graphics.lineBetween(-3, -23, 2, -22)
    graphics.fillStyle(BODY_COLOR)
    graphics.fillEllipse(17, -18, 14, 10)
    graphics.fillCircle(8, -22, 5)
  }

  private drawHappy() {
    const graphics = this.graphics
    graphics.clear()
    graphics.fillStyle(BODY_COLOR)
    graphics.fillEllipse(-12, -3, 16, 7)
    graphics.fillEllipse(12, -3, 16, 7)
    graphics.fillEllipse(-25, -40, 10, 17)
    graphics.fillEllipse(25, -40, 10, 17)
    graphics.fillCircle(-15, -49, 9)
    graphics.fillCircle(15, -49, 9)
    graphics.fillEllipse(0, -27, 46, 50)
    graphics.fillStyle(0xc4e9dc)
    graphics.fillEllipse(-7, -41, 11, 6)
    graphics.fillStyle(0xf3a6a2)
    graphics.fillEllipse(-14, -25, 8, 5)
    graphics.fillEllipse(14, -25, 8, 5)
    graphics.fillStyle(FACE_COLOR)
    graphics.lineStyle(2.5, FACE_COLOR)
    for (const x of [-9, 9]) {
      graphics.lineBetween(x - 4, -32, x, -36)
      graphics.lineBetween(x, -36, x + 4, -32)
    }
    graphics.fillEllipse(0, -23, 10, 12)
  }
}
