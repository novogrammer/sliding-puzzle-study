import { BOARD_SIZE } from './puzzle.ts'
import type { BoardSize } from './puzzle.ts'

export const BOARD_X = 19.5
export const BOARD_Y = 128
export const BOARD_WIDTH = 336
export const TILE_SIZE = BOARD_WIDTH / BOARD_SIZE

export function cellPosition(index: number, size: BoardSize = BOARD_SIZE): { x: number; y: number } {
  const tileSize = BOARD_WIDTH / size
  return {
    x: BOARD_X + index % size * tileSize,
    y: BOARD_Y + Math.floor(index / size) * tileSize,
  }
}

export function containsCell(index: number, x: number, y: number, size: BoardSize = BOARD_SIZE): boolean {
  const cell = cellPosition(index, size)
  const tileSize = BOARD_WIDTH / size
  // 境界は左・上を含み、右・下を含めず、隣のマスと重複させない。
  return x >= cell.x && x < cell.x + tileSize
    && y >= cell.y && y < cell.y + tileSize
}

export function constrainDrag(from: number, to: number, x: number, y: number, size: BoardSize = BOARD_SIZE) {
  const start = cellPosition(from, size)
  const end = cellPosition(to, size)
  return {
    x: Math.max(Math.min(start.x, end.x), Math.min(Math.max(start.x, end.x), x)),
    y: Math.max(Math.min(start.y, end.y), Math.min(Math.max(start.y, end.y), y)),
  }
}
