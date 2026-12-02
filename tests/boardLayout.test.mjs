import assert from 'node:assert/strict'
import test from 'node:test'
import { BOARD_X, BOARD_Y, cellPosition, constrainDrag, containsCell, BOARD_WIDTH } from '../src/boardLayout.ts'

const TILE_SIZE = BOARD_WIDTH / 3

test('盤面内の各位置は1マスだけに属し、盤面の外では成立しない', () => {
  for (let index = 0; index < 9; index++) {
    const { x, y } = cellPosition(index, 3)
    for (const [px, py] of [[x, y], [x + TILE_SIZE / 2, y + TILE_SIZE / 2], [x + TILE_SIZE - 0.01, y + TILE_SIZE - 0.01]]) {
      const hits = Array.from({ length: 9 }, (_, cell) => cell).filter(cell => containsCell(cell, px, py, 3))
      assert.deepEqual(hits, [index])
    }
  }
  for (const [x, y] of [[BOARD_X - 1, BOARD_Y], [BOARD_X + BOARD_WIDTH, BOARD_Y], [BOARD_X, BOARD_Y - 1], [BOARD_X, BOARD_Y + BOARD_WIDTH]]) {
    assert.equal(Array.from({ length: 9 }, (_, cell) => containsCell(cell, x, y, 3)).some(Boolean), false)
  }
})

test('スワイプは上下左右の空白方向だけに動き、元の位置と空白を越えない', () => {
  const from = 4
  const start = cellPosition(from, 3)
  for (const to of [1, 3, 5, 7]) {
    const end = cellPosition(to, 3)
    const dx = Math.sign(end.x - start.x)
    const dy = Math.sign(end.y - start.y)
    assert.deepEqual(constrainDrag(from, to, start.x + dx * 48, start.y + dy * 48, 3), {
      x: start.x + dx * 48, y: start.y + dy * 48,
    })
    assert.deepEqual(constrainDrag(from, to, start.x + dx * 500, start.y + dy * 500, 3), end)
    assert.deepEqual(constrainDrag(from, to, start.x - dx * 500, start.y - dy * 500, 3), start)
    const position = constrainDrag(from, to, start.x + 99, start.y + 99, 3)
    if (dx === 0) assert.equal(position.x, start.x)
    if (dy === 0) assert.equal(position.y, start.y)
  }
})

test('ピースの位置が空白まで制限されても、指を空白の外で離したら成立しない', () => {
  const target = cellPosition(5, 3)
  assert.deepEqual(constrainDrag(4, 5, 999, target.y, 3), target)
  assert.equal(containsCell(5, 999, target.y, 3), false)
  assert.equal(containsCell(5, target.x + 48, target.y + 48, 3), true)
  assert.equal(containsCell(5, cellPosition(4, 3).x + 48, target.y + 48, 3), false)
})

test('4×4は72pxずつで盤面を埋め、端の判定とスワイプにも同じサイズを使う', () => {
  for (let index = 0; index < 16; index++) {
    const cell = cellPosition(index, 4)
    assert.equal(containsCell(index, cell.x + 36, cell.y + 36, 4), true)
    const hits = Array.from({ length: 16 }, (_, i) => i).filter(i => containsCell(i, cell.x, cell.y, 4))
    assert.deepEqual(hits, [index])
  }
  const start = cellPosition(14, 4)
  const end = cellPosition(15, 4)
  assert.equal(end.x - start.x, 72)
  assert.deepEqual(constrainDrag(14, 15, 999, -999, 4), end)
  assert.equal(containsCell(15, end.x + 72, end.y, 4), false)
})
