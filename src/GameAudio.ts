import type Phaser from 'phaser'
import { BgmPlayer } from './BgmPlayer.ts'

export class GameAudio {
  private readonly manager: Phaser.Sound.BaseSoundManager
  private readonly context: AudioContext | undefined
  private readonly musicGain: GainNode | undefined
  private readonly bgm: BgmPlayer | undefined
  private hidden = false
  private active = false
  private generation = 0
  private disposed = false
  private visibilityTask: Promise<void> = Promise.resolve()

  constructor(manager: Phaser.Sound.BaseSoundManager, cache: Phaser.Cache.BaseCache) {
    this.manager = manager
    // 一時的なウインドウblurではなく、ページ非表示に合わせて音を止める。
    manager.pauseOnBlur = false
    if ('context' in manager && 'destination' in manager) {
      const webAudio = manager as Phaser.Sound.WebAudioSoundManager
      this.context = webAudio.context
      this.musicGain = this.context.createGain()
      this.musicGain.gain.value = 0.7
      this.musicGain.connect(webAudio.destination)
      this.bgm = new BgmPlayer(this.context, this.musicGain, {
        intro: cache.get('bgm-intro'),
        loop: cache.get('bgm-loop'),
        outro: cache.get('bgm-outro'),
      })
    }
  }

  async start(): Promise<boolean> {
    if (this.disposed) return false
    const generation = ++this.generation
    this.active = false
    this.bgm?.stop()
    this.manager.stopByKey('piece-move')
    if (!this.context || !this.bgm) return false
    try {
      // HTMLのスタートボタンのユーザー操作から呼び出して再生制限を解除する。
      await this.context.resume()
      if (generation !== this.generation) return false
      if (this.context.state !== 'running' && !this.hidden) return false
      this.bgm.start()
      this.active = true
      this.setHidden(this.hidden)
      return true
    } catch {
      if (generation === this.generation) this.bgm.stop()
      // 音を利用できない環境でもゲーム進行を止めない。
      return false
    }
  }

  elapsedMs(): number | undefined {
    return this.active ? this.bgm!.elapsedSeconds() * 1_000 : undefined
  }

  playMove() {
    if (!this.hidden) this.manager.play('piece-move', { volume: 0.8 })
  }

  finish() { if (this.active) this.bgm!.finish() }

  setHidden(hidden: boolean): Promise<void> {
    this.hidden = hidden
    const context = this.context
    if (!context) return Promise.resolve()
    // 素早いタブ切り替えでもsuspend/resumeの完了順序を保つ。
    this.visibilityTask = this.visibilityTask.then(async () => {
      if (this.disposed) return
      if (this.hidden) await context.suspend()
      else if (this.active) await context.resume()
    }).catch(() => { /* 次のスタート操作で再度resumeを試す。 */ })
    return this.visibilityTask
  }

  destroy() {
    this.disposed = true
    this.generation++
    this.active = false
    this.bgm?.stop()
    this.manager.stopByKey('piece-move')
    this.musicGain?.disconnect()
  }
}
