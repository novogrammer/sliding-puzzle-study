import assert from 'node:assert/strict'
import test from 'node:test'
import { createSolvedBoard, getMoveTarget, isSolved, moveTile } from '../src/puzzle.ts'

test('固定盤面は合法移動で作られ、4手で完成状態に戻せる', () => {
  let board = createSolvedBoard(3)
  for (const index of [7, 4, 3, 6]) board = moveTile(board, index)
  assert.equal(isSolved(board), false)
  assert.deepEqual([...board].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8])
  for (const index of [3, 4, 7, 8]) {
    board = moveTile(board, index)
    assert.notEqual(board, null)
  }
  assert.deepEqual(board, createSolvedBoard(3))
  assert.equal(isSolved(board), true)
})

test('空白の上下左右だけが移動でき、元の盤面は変更しない', () => {
  const board = [1, 2, 3, 4, 0, 5, 6, 7, 8]
  const before = [...board]
  for (const index of [1, 3, 5, 7]) {
    assert.equal(getMoveTarget(board, index), 4)
    const next = moveTile(board, index)
    assert.equal(next[4], board[index])
    assert.equal(next[index], 0)
    assert.deepEqual(board, before)
  }
  for (const index of [-1, 0, 2, 4, 6, 8, 9, 1.5]) {
    assert.equal(moveTile(board, index), null)
    assert.deepEqual(board, before)
  }
})

test('配列上で隣でも、行をまたぐ移動は認めない', () => {
  const board = [1, 2, 3, 0, 4, 5, 6, 7, 8]
  assert.equal(moveTile(board, 2), null)
  assert.equal(getMoveTarget(board, 4), 3)
})

test('空白だけ正しい配置や、不完全な配列を完成としない', () => {
  assert.equal(isSolved([2, 1, 3, 4, 5, 6, 7, 8, 0]), false)
  assert.equal(isSolved([1, 2, 3, 4, 5, 6, 7, 0, 8]), false)
  assert.equal(isSolved([]), false)
  assert.equal(isSolved([1, 2, 3]), false)
})
