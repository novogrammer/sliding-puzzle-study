export const BOARD_SIZE = 3
export const EMPTY = 0
export type BoardSize = 3 | 4

export function createSolvedBoard(size: BoardSize = BOARD_SIZE): number[] {
  return Array.from({ length: size ** 2 }, (_, index) => (index + 1) % (size ** 2))
}

export function getMoveTarget(board: readonly number[], index: number): number | null {
  if (!Number.isInteger(index) || index < 0 || index >= board.length || board[index] === EMPTY) {
    return null
  }
  const emptyIndex = board.indexOf(EMPTY)
  if (emptyIndex < 0) return null
  const size = Math.sqrt(board.length)
  if (size !== 3 && size !== 4) return null
  const distance = Math.abs(index % size - emptyIndex % size)
    + Math.abs(Math.floor(index / size) - Math.floor(emptyIndex / size))
  return distance === 1 ? emptyIndex : null
}

export function moveTile(board: readonly number[], index: number): number[] | null {
  const target = getMoveTarget(board, index)
  if (target === null) return null
  const next = [...board]
  next[target] = board[index]
  next[index] = EMPTY
  return next
}

export function isSolved(board: readonly number[]): boolean {
  return (board.length === 9 || board.length === 16)
    && board.every((tile, index) => tile === (index + 1) % board.length)
}

export function createFixedBoard(): number[] {
  let board = createSolvedBoard()
  // 完成状態から4手。逆順に動かせば必ず完成する検証用の固定配置。
  for (const index of [7, 4, 3, 6]) board = moveTile(board, index)!
  return board
}
