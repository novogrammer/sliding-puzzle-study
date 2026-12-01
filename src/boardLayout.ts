import { BOARD_SIZE } from './puzzle.ts'

export const BOARD_X = 19.5
export const BOARD_Y = 128
export const BOARD_WIDTH = 336
export const TILE_SIZE = BOARD_WIDTH / BOARD_SIZE

export function cellPosition(index: number): { x: number; y: number } {
  return {
    x: BOARD_X + index % BOARD_SIZE * TILE_SIZE,
    y: BOARD_Y + Math.floor(index / BOARD_SIZE) * TILE_SIZE,
  }
}

export function containsCell(index: number, x: number, y: number): boolean {
  const cell = cellPosition(index)
  // 境界は左・上を含み、右・下を含めず、隣のマスと重複させない。
  return x >= cell.x && x < cell.x + TILE_SIZE
    && y >= cell.y && y < cell.y + TILE_SIZE
}

export function constrainDrag(from: number, to: number, x: number, y: number) {
  const start = cellPosition(from)
  const end = cellPosition(to)
  return {
    x: Math.max(Math.min(start.x, end.x), Math.min(Math.max(start.x, end.x), x)),
    y: Math.max(Math.min(start.y, end.y), Math.min(Math.max(start.y, end.y), y)),
  }
}
