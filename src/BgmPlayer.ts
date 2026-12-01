export const BGM_BPM = 120
export const BEATS_PER_BAR = 4
export const BAR_SECONDS = 60 / BGM_BPM * BEATS_PER_BAR
export const INTRO_SECONDS = BAR_SECONDS
export const LOOP_SECONDS = BAR_SECONDS * 4
export const OUTRO_SECONDS = BAR_SECONDS * 2
const START_LEAD_SECONDS = 0.02
const FADE_SECONDS = 0.01

export interface BgmBuffers {
  intro: AudioBuffer
  loop: AudioBuffer
  outro: AudioBuffer
}

interface Voice {
  source: AudioBufferSourceNode
  gain: GainNode
}

export function nextBarTime(now: number, loopStartedAt: number): number {
  if (now < loopStartedAt) return loopStartedAt
  return loopStartedAt + (Math.floor((now - loopStartedAt) / BAR_SECONDS + 1e-9) + 1) * BAR_SECONDS
}

// 同梱MP3のiTunSMPB: 48kHz・priming 528フレーム。
// デコーダーが既に余白を除去している場合は二重にトリミングしない。
export function musicOffset(duration: number, musicSeconds: number): number {
  return duration - musicSeconds > 0.05 ? 528 / 48_000 : 0
}

// PhaserのAudioContext・デコード済みキャッシュを共有するBGM専用の予約再生。
// Web Audioの時計で予約するため、フレーム間隔によって小節の切り替えが遅れない。
export class BgmPlayer {
  private readonly context: AudioContext
  private readonly destination: AudioNode
  private readonly buffers: BgmBuffers
  private readonly voices = new Set<Voice>()
  private loop: Voice | undefined
  private startedAt: number | undefined
  private outroAt: number | undefined

  constructor(context: AudioContext, destination: AudioNode, buffers: BgmBuffers) {
    this.context = context
    this.destination = destination
    this.buffers = buffers
  }

  start() {
    this.stop()
    const when = this.context.currentTime + START_LEAD_SECONDS
    this.startedAt = when
    const intro = this.createVoice(this.buffers.intro, when, INTRO_SECONDS)
    this.endVoice(intro, when + INTRO_SECONDS)
    this.loop = this.createVoice(this.buffers.loop, when + INTRO_SECONDS, LOOP_SECONDS, true)
  }

  elapsedSeconds(): number {
    return this.startedAt === undefined ? 0 : Math.max(0, this.context.currentTime - this.startedAt)
  }

  finish(): number | undefined {
    if (this.startedAt === undefined || !this.loop) return undefined
    if (this.outroAt !== undefined) return this.outroAt
    const when = nextBarTime(this.context.currentTime, this.startedAt + INTRO_SECONDS)
    this.outroAt = when
    // ループを切る瞬間の波形段差を短いクロスフェードで抑える。
    this.loop.gain.gain.setValueAtTime(1, when)
    this.loop.gain.gain.linearRampToValueAtTime(0, when + FADE_SECONDS)
    this.loop.source.stop(when + FADE_SECONDS)
    this.createVoice(this.buffers.outro, when, OUTRO_SECONDS)
    return when
  }

  stop() {
    for (const voice of this.voices) {
      voice.source.onended = null
      voice.source.stop()
      voice.source.disconnect()
      voice.gain.disconnect()
    }
    this.voices.clear()
    this.loop = undefined
    this.startedAt = undefined
    this.outroAt = undefined
  }

  private createVoice(buffer: AudioBuffer, when: number, musicSeconds: number, loop = false): Voice {
    const source = this.context.createBufferSource()
    const gain = this.context.createGain()
    source.buffer = buffer
    source.loop = loop
    const offset = musicOffset(buffer.duration, musicSeconds)
    if (loop) {
      source.loopStart = offset
      source.loopEnd = offset + LOOP_SECONDS
    }
    source.connect(gain)
    gain.connect(this.destination)
    gain.gain.setValueAtTime(0, when)
    gain.gain.linearRampToValueAtTime(1, when + FADE_SECONDS)
    const voice = { source, gain }
    this.voices.add(voice)
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
      this.voices.delete(voice)
    }
    source.start(when, offset)
    return voice
  }

  private endVoice(voice: Voice, when: number) {
    voice.gain.gain.setValueAtTime(1, when - FADE_SECONDS)
    voice.gain.gain.linearRampToValueAtTime(0, when)
    voice.source.stop(when)
  }
}
