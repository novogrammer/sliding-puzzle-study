import Phaser from 'phaser'
import { BOARD_WIDTH, BOARD_X, BOARD_Y } from './boardLayout'

const TEXTURE = 'gallery-background'
const WALL_HEIGHT = 536
const FRAME_WIDTH = 12

export function addGalleryBackground(scene: Phaser.Scene) {
  if (!scene.textures.exists(TEXTURE)) {
    const graphics = scene.add.graphics()
    // 出題用の乱数と分け、背景の模様は毎回同じにする。
    const random = new Phaser.Math.RandomDataGenerator(['gallery-texture'])
    graphics.fillStyle(0x96332f).fillRect(0, 0, 375, WALL_HEIGHT)
    // 縦糸と横糸に細かな明暗を付け、静かな布の織り目にする。
    for (let x = 0; x < 375; x += 4) {
      graphics.fillStyle(0x4e302e, 0.1 + random.frac() * 0.06)
      graphics.fillRect(x, 0, 1.5, WALL_HEIGHT)
    }
    for (let y = 0; y < WALL_HEIGHT; y += 4) {
      graphics.fillStyle(0xf0cec0, 0.08 + random.frac() * 0.06)
      graphics.fillRect(0, y, 375, 1.5)
    }
    const left = BOARD_X - FRAME_WIDTH
    const top = BOARD_Y - FRAME_WIDTH
    const size = BOARD_WIDTH + FRAME_WIDTH * 2
    graphics.fillStyle(0x987b58).fillRect(left, top, size, size)
    // 外側は盛り上がり、内側は絵へ向かって落ち込む面取りにする。
    const bevel = (inset: number, width: number, upperLeft: number, lowerRight: number) => {
      const x = left + inset
      const y = top + inset
      const edge = size - inset * 2
      graphics.fillStyle(upperLeft)
      graphics.fillPoints([
        { x, y }, { x: x + edge, y },
        { x: x + edge - width, y: y + width }, { x: x + width, y: y + width },
      ].map(point => new Phaser.Math.Vector2(point.x, point.y)), true)
      graphics.fillPoints([
        { x, y }, { x: x + width, y: y + width },
        { x: x + width, y: y + edge - width }, { x, y: y + edge },
      ].map(point => new Phaser.Math.Vector2(point.x, point.y)), true)
      graphics.fillStyle(lowerRight)
      graphics.fillPoints([
        { x: x + edge, y }, { x: x + edge, y: y + edge },
        { x: x + edge - width, y: y + edge - width }, { x: x + edge - width, y: y + width },
      ].map(point => new Phaser.Math.Vector2(point.x, point.y)), true)
      graphics.fillPoints([
        { x, y: y + edge }, { x: x + width, y: y + edge - width },
        { x: x + edge - width, y: y + edge - width }, { x: x + edge, y: y + edge },
      ].map(point => new Phaser.Math.Vector2(point.x, point.y)), true)
    }
    bevel(0, 3, 0xd4b78a, 0x4c3825)
    bevel(FRAME_WIDTH - 3, 3, 0x4c3825, 0xd4b78a)
    graphics.generateTexture(TEXTURE, 375, WALL_HEIGHT)
    graphics.destroy()
  }
  scene.add.image(0, 0, TEXTURE).setOrigin(0)
}
