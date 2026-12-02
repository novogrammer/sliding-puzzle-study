import { createSolvedBoard, isBoardSize } from '../src/puzzle.ts'
import type { Board, Tiles3, Tiles4 } from '../src/puzzle.ts'

declare const tiles3: Tiles3
declare const tiles4: Tiles4

const board3: Board = { size: 3, tiles: tiles3 }
const board4: Board = { size: 4, tiles: tiles4 }

// @ts-expect-error 3×3に16要素は渡せない。
const wrong3: Board = { size: 3, tiles: tiles4 }
// @ts-expect-error 4×4に9要素は渡せない。
const wrong4: Board = { size: 4, tiles: tiles3 }
// @ts-expect-error 不完全な盤面は型として作れない。
const incomplete: Board = { size: 3, tiles: [1, 2, 0] }
// @ts-expect-error サイズを保持せず盤面を生成することはできない。
createSolvedBoard()
// @ts-expect-error 対応外のサイズは指定できない。
createSolvedBoard(5)
// @ts-expect-error 読み取り専用のピース配列は外から書き換えられない。
board3.tiles[0] = 0
// @ts-expect-error 3×3には10番目の要素はない。
board3.tiles[9]

function checkNarrowing(board: Board, value: unknown) {
  if (board.size === 3) {
    const length: 9 = board.tiles.length
    const tiles: Tiles3 = board.tiles
    void [length, tiles]
  } else {
    const length: 16 = board.tiles.length
    const tiles: Tiles4 = board.tiles
    void [length, tiles]
  }
  if (isBoardSize(value)) createSolvedBoard(value)
}

void [board3, board4, wrong3, wrong4, incomplete, checkNarrowing]
