import intro from './assets/audio/bgm-intro.mp3?no-inline'
import loop from './assets/audio/bgm-loop.mp3?no-inline'
import outro from './assets/audio/bgm-outro.mp3?no-inline'
import move from './assets/audio/piece-move.mp3?no-inline'

export const AUDIO_ASSETS = [
  { key: 'bgm-intro', url: intro },
  { key: 'bgm-loop', url: loop },
  { key: 'bgm-outro', url: outro },
  { key: 'piece-move', url: move },
] as const
