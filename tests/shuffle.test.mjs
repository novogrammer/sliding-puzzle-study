import assert from 'node:assert/strict'
import test from 'node:test'
import { createSolvedBoard, getMoveTarget, isSolved, moveTile } from '../src/puzzle.ts'
import { generateShuffle, SHUFFLE_COUNTS } from '../src/shuffle.ts'

function seededRandom(seed) {
  let value = seed
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0
    return value / 2 ** 32
  }
}

for (const size of [3, 4]) {
  test(`${size}×${size}: 100系列で指定回数・合法移動・即時往復なし・未完成・可解を保つ`, () => {
    for (let seed = 0; seed < 100; seed++) {
      const steps = generateShuffle(size, SHUFFLE_COUNTS[size], seededRandom(seed))
      assert.equal(steps.length, SHUFFLE_COUNTS[size])
      let board = createSolvedBoard(size)
      let previousEmpty = -1
      const undo = []
      for (const from of steps) {
        const to = getMoveTarget(board, from)
        assert.notEqual(to, null)
        assert.notEqual(from, previousEmpty)
        previousEmpty = to
        undo.push(to)
        board = moveTile(board, from)
      }
      assert.equal(isSolved(board), false)
      assert.deepEqual([...board.tiles].sort((a, b) => a - b), Array.from({ length: size ** 2 }, (_, i) => i))
      for (const index of undo.reverse()) board = moveTile(board, index)
      assert.deepEqual(board, createSolvedBoard(size))
    }
  })
}

test('完成に戻った手順は全体を破棄し、指定回数の新しい手順を返す', () => {
  // 2×2領域を3周すると元へ戻る。直前の逆戻りは含まない。
  const solvedPath = [7, 4, 5, 8, 7, 4, 5, 8, 7, 4, 5, 8]
  const acceptedPath = [7, 4, 1, 0, 3, 6, 7, 4, 1, 0, 3, 6]
  const values = []
  for (const path of [solvedPath, acceptedPath]) {
    let board = createSolvedBoard(3)
    let previousEmpty = -1
    for (const from of path) {
      const options = board.tiles.flatMap((_, i) => i !== previousEmpty && getMoveTarget(board, i) !== null ? [i] : [])
      assert.ok(options.includes(from))
      values.push((options.indexOf(from) + 0.5) / options.length)
      previousEmpty = board.tiles.indexOf(0)
      board = moveTile(board, from)
    }
    assert.equal(isSolved(board), path === solvedPath)
  }
  let calls = 0
  assert.deepEqual(generateShuffle(3, 12, () => values[calls++]), acceptedPath)
  assert.equal(calls, 24)
})

test('無効な回数や乱数値を拒否し、無限の再生成もしない', () => {
  for (const count of [0, -1, 1.5, Infinity]) assert.throws(() => generateShuffle(3, count), RangeError)
  for (const value of [-1, 1, NaN]) assert.throws(() => generateShuffle(3, 24, () => value), RangeError)
  // 同じ選択列を繰り返して毎回完成する乱数源。
  const path = [7, 4, 5, 8, 7, 4, 5, 8, 7, 4, 5, 8]
  let board = createSolvedBoard(3)
  let previousEmpty = -1
  const values = path.map(from => {
    const options = board.tiles.flatMap((_, i) => i !== previousEmpty && getMoveTarget(board, i) !== null ? [i] : [])
    const value = (options.indexOf(from) + 0.5) / options.length
    previousEmpty = board.tiles.indexOf(0)
    board = moveTile(board, from)
    return value
  })
  let index = 0
  assert.throws(() => generateShuffle(3, 12, () => values[index++ % values.length]), /Could not generate/)
})
