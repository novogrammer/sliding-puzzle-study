import Phaser from 'phaser'
import imageUrl from './assets/puzzle-gradient.png'
import { EMPTY, getMoveTarget } from './puzzle'
import type { BoardSize } from './puzzle'
import { BOARD_WIDTH, BOARD_X, BOARD_Y, cellPosition, constrainDrag, containsCell } from './boardLayout'
import { generateShuffle, SHUFFLE_COUNTS, SHUFFLE_DURATION_MS, SHUFFLE_PREVIEW_MS } from './shuffle'
import { PlaySession } from './PlaySession'
import type { GameUI } from './GameUI'
import { AUDIO_ASSETS } from './audioAssets'
import { GameAudio } from './GameAudio'
import { Mascot } from './Mascot'
import { MASCOT_ASSETS } from './mascotAssets'
import { rainbowColor } from './rainbow'
import { addGalleryBackground } from './galleryBackground'

const TEXTURE = 'puzzle'
const MOVE_DURATION_MS = 250
const DRAG_DISTANCE = 12 // Canvas座標。375px基準では6px。操作感に応じて調整する。

interface TileView {
  value: number
  image: Phaser.GameObjects.Image
  border: Phaser.GameObjects.Graphics
}

interface Press {
  pointerId: number
  from: number
  to: number | null
  tile: TileView | undefined
  dragging: boolean
}

export class PuzzleScene extends Phaser.Scene {
  private session = new PlaySession(3) // UIの初期選択。共通処理のデフォルトにはしない。
  private tiles: TileView[] = []
  private filler: Phaser.GameObjects.Image | undefined
  private press: Press | undefined
  private moving = false
  private hueStartedAt = 0
  private shuffleSteps: number[] = []
  private shuffleIndex = 0
  private shuffleStartedAt = 0
  private audio: GameAudio | undefined
  private mascot: Mascot | undefined
  private audioStarting = false
  private shuffleElapsed = 0
  private readonly ui: GameUI

  constructor(ui: GameUI) {
    super('puzzle')
    this.ui = ui
  }

  preload() {
    this.load.image(TEXTURE, imageUrl)
    for (const asset of MASCOT_ASSETS) this.load.image(asset.key, asset.url)
    for (const asset of AUDIO_ASSETS) this.load.audio(asset.key, asset.url)
  }

  create() {
    this.session = new PlaySession(this.session.size)
    this.audio = new GameAudio(this.sound, this.cache.audio)
    this.audio.setHidden(document.hidden)
    this.session.setHidden(document.hidden, performance.now())
    this.cameras.main.setOrigin(0, 0).setZoom(2)
    // 壁と額縁。床の部分は透過し、HTMLの床パターンを見せる。
    addGalleryBackground(this)
    this.add.rectangle(BOARD_X, BOARD_Y, BOARD_WIDTH, BOARD_WIDTH, 0x000000).setOrigin(0)
    this.mascot = new Mascot(this)
    this.buildBoard()
    this.ui.show('ready', this.session.size)

    this.input.dragDistanceThreshold = DRAG_DISTANCE
    this.input.dragTimeThreshold = 0
    this.input.on('pointerdown', this.pointerDown, this)
    this.input.on('pointerup', this.pointerUp, this)
    this.input.on('pointerupoutside', this.pointerUpOutside, this)
    this.input.on('dragstart', this.dragStart, this)
    this.input.on('drag', this.drag, this)
    this.input.on('dragend', this.dragEnd, this)

    const cancel = () => this.cancelPress()
    const onVisibilityChange = () => {
      this.session.setHidden(document.hidden, performance.now())
      this.audio?.setHidden(document.hidden)
      if (document.hidden) cancel()
    }
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', onVisibilityChange)
    const unsubscribe = this.ui.listen(size => this.selectSize(size), () => this.start(), () => this.returnToReady())
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cancelPress()
      this.audio?.destroy()
      this.audio = undefined
      this.mascot?.destroy()
      this.mascot = undefined
      unsubscribe()
      window.removeEventListener('blur', cancel)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      this.input.off('pointerdown', this.pointerDown, this)
      this.input.off('pointerup', this.pointerUp, this)
      this.input.off('pointerupoutside', this.pointerUpOutside, this)
      this.input.off('dragstart', this.dragStart, this)
      this.input.off('drag', this.drag, this)
      this.input.off('dragend', this.dragEnd, this)
      this.tweens.killAll()
    })
  }

  update() {
    this.mascot?.update()
    if (this.session.phase === 'shuffling' && !document.hidden && !this.audioStarting) this.updateShuffle()
    if (this.session.phase === 'playing') this.ui.updateTime(this.session.elapsedAt(performance.now()))
    const showBorders = this.session.phase === 'playing'
      || (this.session.phase === 'shuffling' && this.shuffleElapsed >= SHUFFLE_PREVIEW_MS)
    const color = rainbowColor(this.time.now - this.hueStartedAt)
    for (const { image, border } of this.tiles) {
      border.clear()
      if (showBorders) border.lineStyle(1, color, 1)
        .strokeRect(image.x, image.y, this.tileSize, this.tileSize)
    }
  }

  private get tileSize() { return BOARD_WIDTH / this.session.size }

  private frame(value: number) { return `${this.session.size}-${value}` }

  private buildBoard() {
    this.cancelPress()
    for (const tile of this.tiles) {
      tile.image.destroy()
      tile.border.destroy()
    }
    this.filler?.destroy()
    this.tiles = []
    const size = this.session.size
    const texture = this.textures.get(TEXTURE)
    const sourceSize = 720 / size
    for (let value = 1; value <= size ** 2; value++) {
      const index = value - 1
      if (!texture.has(this.frame(value))) {
        texture.add(this.frame(value), 0, index % size * sourceSize,
          Math.floor(index / size) * sourceSize, sourceSize, sourceSize)
      }
    }
    this.session.board.tiles.forEach((value, index) => {
      if (value === EMPTY) return
      const { x, y } = cellPosition(index, size)
      const image = this.add.image(x, y, TEXTURE, this.frame(value))
        .setOrigin(0).setDisplaySize(this.tileSize, this.tileSize).setInteractive()
      this.input.setDraggable(image)
      this.tiles.push({ value, image, border: this.add.graphics() })
    })
    const { x, y } = cellPosition(size ** 2 - 1, size)
    this.filler = this.add.image(x, y, TEXTURE, this.frame(size ** 2))
      .setOrigin(0).setDisplaySize(this.tileSize, this.tileSize)
  }

  private selectSize(size: BoardSize) {
    if (!this.session.selectSize(size)) return
    this.buildBoard()
  }

  private async start() {
    if (this.session.phase !== 'ready') return
    const steps = generateShuffle(this.session.size, SHUFFLE_COUNTS[this.session.size])
    if (!this.session.start()) return
    this.mascot?.shuffle()
    this.buildBoard()
    this.shuffleSteps = steps
    this.shuffleIndex = 0
    this.shuffleElapsed = 0
    this.audioStarting = true
    this.ui.show('shuffling', this.session.size)
    await this.audio!.start()
    if (!this.audio) return
    this.audioStarting = false
    this.shuffleStartedAt = this.time.now
    this.hueStartedAt = this.time.now + SHUFFLE_PREVIEW_MS
  }

  private updateShuffle() {
    this.shuffleElapsed = this.audio?.elapsedMs() ?? this.time.now - this.shuffleStartedAt
    const elapsed = this.shuffleElapsed - SHUFFLE_PREVIEW_MS
    if (elapsed < 0) return
    this.filler!.setVisible(false)
    const progress = Math.min(1, elapsed / (SHUFFLE_DURATION_MS - SHUFFLE_PREVIEW_MS)) * this.shuffleSteps.length
    const finishedSteps = Math.min(this.shuffleSteps.length, Math.floor(progress))
    // 描画間隔が空いても、採用した手順と最終盤面を一致させる。
    while (this.shuffleIndex < finishedSteps) {
      const from = this.shuffleSteps[this.shuffleIndex]
      const tile = this.tiles.find(tile => tile.value === this.session.board.tiles[from])!
      const to = getMoveTarget(this.session.board, from)!
      const { x, y } = cellPosition(to, this.session.size)
      tile.image.setPosition(x, y)
      this.session.shuffleMove(from)
      this.shuffleIndex++
    }
    if (this.shuffleIndex === this.shuffleSteps.length) {
      this.session.beginPlaying(performance.now())
      this.mascot?.think()
      this.ui.show('playing', this.session.size)
      return
    }
    const from = this.shuffleSteps[this.shuffleIndex]
    const to = getMoveTarget(this.session.board, from)!
    const start = cellPosition(from, this.session.size)
    const end = cellPosition(to, this.session.size)
    const fraction = progress - finishedSteps
    this.tiles.find(tile => tile.value === this.session.board.tiles[from])!.image.setPosition(
      Phaser.Math.Linear(start.x, end.x, fraction), Phaser.Math.Linear(start.y, end.y, fraction),
    )
  }

  private returnToReady() {
    if (!this.session.returnToReady()) return
    this.mascot?.reset()
    this.buildBoard()
    this.ui.show('ready', this.session.size)
  }

  private pointerDown(pointer: Phaser.Input.Pointer, objects: Phaser.GameObjects.GameObject[]) {
    if (this.press || this.moving || this.session.phase !== 'playing' || !pointer.primaryDown || document.hidden) return
    const tile = this.tiles.find(tile => objects.includes(tile.image))
    const from = tile ? this.session.board.tiles.indexOf(tile.value) : -1
    // 空白や無効なピースを触った場合も、その指を離すまでは別の指を受け付けない。
    this.press = { pointerId: pointer.id, from, to: getMoveTarget(this.session.board, from), tile, dragging: false }
  }

  private pointerUp(pointer: Phaser.Input.Pointer) {
    const press = this.press
    if (!press || press.pointerId !== pointer.id) return
    if (pointer.wasCanceled || press.dragging) {
      this.cancelPress()
      return
    }
    this.press = undefined
    const position = this.cameras.main.getWorldPoint(pointer.x, pointer.y)
    if (press.tile && press.to !== null && containsCell(press.from, position.x, position.y, this.session.size)) {
      this.move(press, true)
    }
  }

  private pointerUpOutside(pointer: Phaser.Input.Pointer) {
    if (this.press?.pointerId === pointer.id) this.cancelPress()
  }

  private dragStart(pointer: Phaser.Input.Pointer, object: Phaser.GameObjects.GameObject) {
    if (this.press?.pointerId !== pointer.id || this.press.tile?.image !== object) return
    this.press.dragging = true
  }

  private drag(pointer: Phaser.Input.Pointer, object: Phaser.GameObjects.GameObject, x: number, y: number) {
    const press = this.press
    if (!press || press.pointerId !== pointer.id || press.tile?.image !== object || press.to === null) return
    const position = constrainDrag(press.from, press.to, x, y, this.session.size)
    press.tile.image.setPosition(position.x, position.y)
  }

  private dragEnd(pointer: Phaser.Input.Pointer, object: Phaser.GameObjects.GameObject) {
    const press = this.press
    if (!press || press.pointerId !== pointer.id || press.tile?.image !== object) return
    const position = this.cameras.main.getWorldPoint(pointer.x, pointer.y)
    if (!pointer.wasCanceled && pointer.upElement === this.game.canvas
      && press.to !== null && containsCell(press.to, position.x, position.y, this.session.size)) {
      this.press = undefined
      this.move(press, false)
    } else {
      this.cancelPress()
    }
  }

  private cancelPress() {
    if (this.press?.tile) {
      const { x, y } = cellPosition(this.press.from, this.session.size)
      this.press.tile.image.setPosition(x, y)
    }
    this.press = undefined
  }

  private move(press: Press, animate: boolean) {
    if (!press.tile || press.to === null || this.session.phase !== 'playing') return
    const { x, y } = cellPosition(press.to, this.session.size)
    this.moving = true
    const finish = () => {
      if (this.session.move(press.from, performance.now())) this.audio?.playMove()
      this.moving = false
      if (this.session.phase === 'result') this.complete()
    }
    if (animate) {
      this.tweens.add({ targets: press.tile.image, x, y, duration: MOVE_DURATION_MS, ease: 'Linear', onComplete: finish })
    } else {
      press.tile.image.setPosition(x, y)
      finish()
    }
  }

  private complete() {
    this.audio?.finish()
    for (const tile of this.tiles) tile.border.clear()
    this.filler!.setVisible(true)
    this.mascot?.celebrate()
    this.ui.showResult(this.session.elapsedAt(performance.now()), this.session.moves, this.session.size)
  }
}
