import type Phaser from 'phaser'

export function isWebAudioSoundManager(
  manager: Phaser.Sound.BaseSoundManager,
): manager is Phaser.Sound.WebAudioSoundManager {
  return 'context' in manager && 'destination' in manager
}
