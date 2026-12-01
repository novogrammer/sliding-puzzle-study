import Phaser from 'phaser'
import imageUrl from './assets/puzzle-gradient.png'
import { BOARD_SIZE, createFixedBoard, EMPTY, getMoveTarget, isSolved, moveTile } from './puzzle'
import { BOARD_WIDTH, BOARD_X, BOARD_Y, cellPosition, constrainDrag, containsCell, TILE_SIZE } from './boardLayout'

const TEXTURE = 'puzzle'
const MOVE_DURATION_MS = 250
const DRAG_DISTANCE = 12 // Canvas座標。基準レイアウトでは6px。操作感に応じて調整する。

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
  private board = createFixedBoard()
  private tiles: TileView[] = []
  private press: Press | undefined
  private moving = false
  private completed = false
  private hueStartedAt = 0
  private readonly onComplete: () => void

  constructor(onComplete: () => void) {
    super('puzzle')
    this.onComplete = onComplete
  }

  preload() {
    this.load.image(TEXTURE, imageUrl)
  }

  create() {
    this.board = createFixedBoard()
    this.tiles = []
    this.press = undefined
    this.moving = false
    this.completed = false
    this.hueStartedAt = this.time.now
    this.cameras.main.setOrigin(0, 0).setZoom(2)
    this.add.rectangle(BOARD_X, BOARD_Y, BOARD_WIDTH, BOARD_WIDTH, 0x000000).setOrigin(0)

    const texture = this.textures.get(TEXTURE)
    const sourceSize = 720 / BOARD_SIZE
    for (let value = 1; value <= BOARD_SIZE ** 2; value++) {
      const index = value - 1
      if (!texture.has(String(value))) {
        texture.add(String(value), 0, index % BOARD_SIZE * sourceSize,
          Math.floor(index / BOARD_SIZE) * sourceSize, sourceSize, sourceSize)
      }
    }

    this.board.forEach((value, index) => {
      if (value === EMPTY) return
      const { x, y } = cellPosition(index)
      const image = this.add.image(x, y, TEXTURE, String(value))
        .setOrigin(0).setDisplaySize(TILE_SIZE, TILE_SIZE)
      const border = this.add.graphics()
      image.setInteractive()
      this.input.setDraggable(image)
      this.tiles.push({ value, image, border })
    })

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
      if (document.hidden) cancel()
    }
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', onVisibilityChange)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cancelPress()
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
    this.update()
  }

  update() {
    if (this.completed) return
    const hue = ((this.time.now - this.hueStartedAt) % 1_000) / 1_000
    const color = Phaser.Display.Color.HSVToRGB(hue, 1, 1).color
    for (const { image, border } of this.tiles) {
      border.clear().lineStyle(1, color, 1)
        .strokeRect(image.x + 0.5, image.y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1)
    }
  }

  private pointerDown(pointer: Phaser.Input.Pointer, objects: Phaser.GameObjects.GameObject[]) {
    if (this.press || this.moving || this.completed || !pointer.primaryDown) return
    const tile = this.tiles.find(tile => objects.includes(tile.image))
    const from = tile ? this.board.indexOf(tile.value) : -1
    // 空白や無効なピースを触った場合も、その指を離すまでは別の指を受け付けない。
    this.press = { pointerId: pointer.id, from, to: getMoveTarget(this.board, from), tile, dragging: false }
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
    if (press.tile && press.to !== null && containsCell(press.from, position.x, position.y)) {
      this.move(press, true)
    }
  }

  private pointerUpOutside(pointer: Phaser.Input.Pointer) {
    if (this.press?.pointerId === pointer.id) this.cancelPress()
  }

  private dragStart(pointer: Phaser.Input.Pointer, object: Phaser.GameObjects.GameObject) {
    if (this.press?.pointerId !== pointer.id || this.press.tile?.image !== object) return
    // ドラッグが始まった操作は、取り消してもタップには戻さない。
    this.press.dragging = true
  }

  private drag(pointer: Phaser.Input.Pointer, object: Phaser.GameObjects.GameObject, x: number, y: number) {
    const press = this.press
    if (!press || press.pointerId !== pointer.id || press.tile?.image !== object || press.to === null) return
    const position = constrainDrag(press.from, press.to, x, y)
    press.tile.image.setPosition(position.x, position.y)
  }

  private dragEnd(pointer: Phaser.Input.Pointer, object: Phaser.GameObjects.GameObject) {
    const press = this.press
    if (!press || press.pointerId !== pointer.id || press.tile?.image !== object) return
    const position = this.cameras.main.getWorldPoint(pointer.x, pointer.y)
    if (!pointer.wasCanceled && pointer.upElement === this.game.canvas
      && press.to !== null && containsCell(press.to, position.x, position.y)) {
      this.press = undefined
      this.move(press, false)
    } else {
      this.cancelPress()
    }
  }

  private cancelPress() {
    if (this.press?.tile) {
      const { x, y } = cellPosition(this.press.from)
      this.press.tile.image.setPosition(x, y)
    }
    this.press = undefined
  }

  private move(press: Press, animate: boolean) {
    if (!press.tile || press.to === null) return
    const next = moveTile(this.board, press.from)
    if (!next) return
    const { x, y } = cellPosition(press.to)
    this.moving = true
    const finish = () => {
      this.board = next
      this.moving = false
      if (isSolved(this.board)) this.complete()
    }
    if (animate) {
      this.tweens.add({ targets: press.tile.image, x, y, duration: MOVE_DURATION_MS, ease: 'Linear', onComplete: finish })
    } else {
      press.tile.image.setPosition(x, y)
      finish()
    }
  }

  private complete() {
    this.completed = true
    for (const tile of this.tiles) {
      tile.border.clear()
      tile.image.disableInteractive()
    }
    const { x, y } = cellPosition(BOARD_SIZE ** 2 - 1)
    this.add.image(x, y, TEXTURE, String(BOARD_SIZE ** 2))
      .setOrigin(0).setDisplaySize(TILE_SIZE, TILE_SIZE)
    this.onComplete()
  }
}
