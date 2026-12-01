import Phaser from 'phaser'
import { PuzzleScene } from './PuzzleScene'
import imageUrl from './assets/puzzle-gradient.png'
import './style.scss'

const root = document.querySelector<HTMLElement>('#app')!
const title = document.querySelector<HTMLElement>('#game-title')!
const preview = document.querySelector<HTMLImageElement>('#preview')!
root.dataset.screen = 'playing'
title.textContent = 'スライディングパズル'
preview.src = imageUrl

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 750,
  height: 1200,
  backgroundColor: 0xf1f0eb,
  input: {
    activePointers: 2,
    touch: { capture: false },
    mouse: { preventDefaultWheel: false },
  },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: new PuzzleScene(() => {
    title.textContent = 'クリア'
    root.dataset.screen = 'complete'
    document.querySelector('#game')!.setAttribute('aria-label', '完成したパズル画像')
  }),
})

if (import.meta.hot) import.meta.hot.dispose(() => game.destroy(true))
