export const EMPTY = 0
export type BoardSize = 3 | 4

export type Tiles3 = readonly [
  number, number, number,
  number, number, number,
  number, number, number,
]

export type Tiles4 = readonly [
  number, number, number, number,
  number, number, number, number,
  number, number, number, number,
  number, number, number, number,
]

export type Board =
  | { readonly size: 3; readonly tiles: Tiles3 }
  | { readonly size: 4; readonly tiles: Tiles4 }

export function isBoardSize(value: unknown): value is BoardSize {
  return value === 3 || value === 4
}

export function createSolvedBoard(size: BoardSize): Board {
  if (size === 3) return { size, tiles: [1, 2, 3, 4, 5, 6, 7, 8, EMPTY] }
  return { size, tiles: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, EMPTY] }
}

export function getMoveTarget(board: Board, index: number): number | null {
  const { size, tiles } = board
  if (!Number.isInteger(index) || index < 0 || index >= tiles.length || tiles[index] === EMPTY) {
    return null
  }
  const emptyIndex = tiles.indexOf(EMPTY)
  if (emptyIndex < 0) return null
  const distance = Math.abs(index % size - emptyIndex % size)
    + Math.abs(Math.floor(index / size) - Math.floor(emptyIndex / size))
  return distance === 1 ? emptyIndex : null
}

export function moveTile(board: Board, index: number): Board | null {
  const target = getMoveTarget(board, index)
  if (target === null) return null
  // サイズで絞り込んでからコピーし、要素数とサイズの組を型で維持する。
  if (board.size === 3) {
    const tiles: [...Tiles3] = [...board.tiles]
    tiles[target] = tiles[index]
    tiles[index] = EMPTY
    return { size: 3, tiles }
  }
  const tiles: [...Tiles4] = [...board.tiles]
  tiles[target] = tiles[index]
  tiles[index] = EMPTY
  return { size: 4, tiles }
}

export function isSolved(board: Board): boolean {
  return board.tiles.every((tile, index) => tile === (index + 1) % board.tiles.length)
}
