import Phaser from 'phaser'
import { PuzzleScene } from './PuzzleScene'
import { GameUI } from './GameUI'
import imageUrl from './assets/puzzle-gradient.png'
import './style.scss'

const root = document.querySelector<HTMLElement>('#app')!
const preview = document.querySelector<HTMLImageElement>('#preview')!
root.dataset.screen = 'loading'
preview.src = imageUrl
const ui = new GameUI(root)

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
  scene: new PuzzleScene(ui),
})

if (import.meta.hot) import.meta.hot.dispose(() => game.destroy(true))
