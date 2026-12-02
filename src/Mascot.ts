import type Phaser from 'phaser'

// 375×600pxの基準座標。足元を原点にして、着地位置を保って伸縮する。
const X = 317
const Y = 558
const FACE_COLOR = 0x253c35
const SHADOW_ALPHA = 0.16

export class Mascot {
  private readonly scene: Phaser.Scene
  private readonly body: Phaser.GameObjects.Container
  private readonly image: Phaser.GameObjects.Image
  private readonly shadow: Phaser.GameObjects.Ellipse
  private celebration: Phaser.Tweens.TweenChain | undefined
  private sway: Phaser.Tweens.Tween | undefined

  constructor(scene: Phaser.Scene) {
    this.scene = scene
    this.shadow = scene.add.ellipse(X, Y + 2, 42, 7, FACE_COLOR)
      .setAlpha(SHADOW_ALPHA).setDepth(19)
    // 加工済みの4枚は256×256px、足元は共通で(104, 240)。
    this.image = scene.add.image(0, 0, 'mascot-idle')
      .setOrigin(104 / 256, 240 / 256).setDisplaySize(256 / 3, 256 / 3)
    this.body = scene.add.container(X, Y, [this.image]).setDepth(20)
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
    this.image.setTexture('mascot-idle')
  }

  private drawShuffling() {
    this.image.setTexture('mascot-shuffling')
  }

  private drawThinking() {
    this.image.setTexture('mascot-thinking')
  }

  private drawHappy() {
    this.image.setTexture('mascot-happy')
  }
}
