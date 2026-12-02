import { createSolvedBoard, isSolved, moveTile } from './puzzle.ts'
import type { BoardSize } from './puzzle.ts'

export type PlayPhase = 'ready' | 'shuffling' | 'playing' | 'result'

export class PlaySession {
  size: BoardSize
  board: readonly number[]
  phase: PlayPhase = 'ready'
  moves = 0
  private elapsed = 0
  private startedAt: number | undefined
  private hidden = false

  constructor(size: BoardSize) {
    this.size = size
    this.board = createSolvedBoard(size)
  }

  selectSize(size: BoardSize): boolean {
    if (this.phase !== 'ready') return false
    this.size = size
    this.board = createSolvedBoard(size)
    return true
  }

  start(): boolean {
    if (this.phase !== 'ready') return false
    this.board = createSolvedBoard(this.size)
    this.moves = 0
    this.elapsed = 0
    this.startedAt = undefined
    this.phase = 'shuffling'
    return true
  }

  shuffleMove(index: number): boolean {
    if (this.phase !== 'shuffling') return false
    const next = moveTile(this.board, index)
    if (!next) return false
    this.board = next
    return true
  }

  beginPlaying(now: number): boolean {
    if (this.phase !== 'shuffling' || isSolved(this.board)) return false
    this.phase = 'playing'
    this.startedAt = this.hidden ? undefined : now
    return true
  }

  // 描画側が移動を完了させた時点で呼ぶ。無効・取り消し操作では呼ばない。
  move(index: number, now: number): boolean {
    if (this.phase !== 'playing') return false
    const next = moveTile(this.board, index)
    if (!next) return false
    this.board = next
    this.moves++
    if (isSolved(next)) {
      this.elapsed = this.elapsedAt(now)
      this.startedAt = undefined
      this.phase = 'result'
    }
    return true
  }

  elapsedAt(now: number): number {
    return this.elapsed + (this.startedAt === undefined ? 0 : Math.max(0, now - this.startedAt))
  }

  setHidden(hidden: boolean, now: number) {
    if (hidden === this.hidden) return
    if (this.phase === 'playing') {
      if (hidden) {
        this.elapsed = this.elapsedAt(now)
        this.startedAt = undefined
      } else {
        this.startedAt = now
      }
    }
    this.hidden = hidden
  }

  returnToReady(): boolean {
    if (this.phase !== 'result') return false
    this.phase = 'ready'
    this.board = createSolvedBoard(this.size)
    this.moves = 0
    this.elapsed = 0
    this.startedAt = undefined
    return true
  }
}

export function formatTime(elapsedMs: number): string {
  // 四捨五入で実時間より先の値を表示しない。
  return (Math.floor(Math.max(0, elapsedMs) / 10) / 100).toFixed(2)
}
