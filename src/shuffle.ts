import { createSolvedBoard, getMoveTarget, isSolved, moveTile } from './puzzle.ts'
import type { BoardSize } from './puzzle.ts'

// 難易度を調整する仮値。最短手数を保証する値ではない。
export const SHUFFLE_COUNTS: Record<BoardSize, number> = { 3: 24, 4: 48 }
export const SHUFFLE_DURATION_MS = 2_000
export const SHUFFLE_PREVIEW_MS = 1_000

export function generateShuffle(size: BoardSize, count: number, random: () => number = Math.random): number[] {
  if (!Number.isSafeInteger(count) || count < 1) throw new RangeError('Invalid shuffle count')
  for (let attempt = 0; attempt < 100; attempt++) {
    let board = createSolvedBoard(size)
    let previousEmpty = -1
    const steps: number[] = []
    for (let step = 0; step < count; step++) {
      const candidates = board.tiles.flatMap((_, index) => (
        index !== previousEmpty && getMoveTarget(board, index) !== null ? [index] : []
      ))
      const value = random()
      if (value < 0 || value >= 1 || !Number.isFinite(value)) throw new RangeError('Invalid random value')
      const from = candidates[Math.floor(value * candidates.length)]
      previousEmpty = board.tiles.indexOf(0)
      board = moveTile(board, from)!
      steps.push(from)
    }
    if (!isSolved(board)) return steps
  }
  // 異常な乱数源でも無限ループせず、回数を変えた問題への置き換えもしない。
  throw new Error('Could not generate an unsolved board')
}
