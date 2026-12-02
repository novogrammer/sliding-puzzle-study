import assert from 'node:assert/strict'
import test from 'node:test'
import { PlaySession, formatTime } from '../src/PlaySession.ts'
import { createSolvedBoard } from '../src/puzzle.ts'

test('3×3を初期選択として渡し、準備中だけサイズ選択でき、シャッフルでは回数・時間が増えない', () => {
  const session = new PlaySession(3)
  assert.equal(session.size, 3)
  assert.equal(session.selectSize(4), true)
  assert.deepEqual(session.board, createSolvedBoard(4))
  assert.equal(session.start(), true)
  assert.equal(session.start(), false)
  assert.equal(session.selectSize(3), false)
  assert.equal(session.move(14, 500), false)
  assert.equal(session.returnToReady(), false)
  assert.equal(session.shuffleMove(14), true)
  assert.equal(session.moves, 0)
  assert.equal(session.elapsedAt(5_000), 0)
  assert.equal(session.beginPlaying(5_000), true)
  assert.equal(session.beginPlaying(6_000), false)
  assert.equal(session.elapsedAt(6_000), 1_000)
  assert.equal(session.selectSize(3), false)
  assert.equal(session.shuffleMove(15), false)
})

test('移動完了時だけ数え、完成時の時間を固定し、結果から戻ってもサイズを保持する', () => {
  const session = new PlaySession(3)
  session.selectSize(4)
  session.start()
  session.shuffleMove(14)
  session.beginPlaying(1_000)
  assert.equal(session.move(0, 1_050), false)
  assert.equal(session.moves, 0)
  assert.equal(session.returnToReady(), false)
  // タップの押下ではなく、250msのアニメーション完了時に呼ぶ。
  assert.equal(session.move(15, 1_250), true)
  assert.equal(session.phase, 'result')
  assert.equal(session.moves, 1)
  assert.equal(session.elapsedAt(99_000), 250)
  assert.equal(session.move(14, 99_000), false)
  assert.equal(session.returnToReady(), true)
  assert.equal(session.phase, 'ready')
  assert.equal(session.size, 4)
  assert.equal(session.moves, 0)
  assert.equal(session.elapsedAt(100_000), 0)
  assert.deepEqual(session.board, createSolvedBoard(4))
  session.start()
  session.shuffleMove(11)
  session.beginPlaying(100_000)
  assert.equal(session.elapsedAt(100_020), 20)
})

test('バックグラウンド中を除外し、重複した可視性通知でも二重計測しない', () => {
  const session = new PlaySession(3)
  session.start()
  session.shuffleMove(7)
  session.beginPlaying(1_000)
  session.setHidden(true, 1_500)
  session.setHidden(true, 8_000)
  assert.equal(session.elapsedAt(10_000), 500)
  session.setHidden(false, 10_000)
  session.setHidden(false, 10_100)
  assert.equal(session.elapsedAt(10_250), 750)
  session.setHidden(true, 10_250)
  session.setHidden(false, 20_000)
  session.move(8, 20_250)
  assert.equal(session.elapsedAt(99_000), 1_000)
  session.setHidden(true, 100_000)
  session.setHidden(false, 110_000)
  assert.equal(session.elapsedAt(120_000), 1_000)
})

test('非表示で操作解禁になっても復帰まで計測せず、完成状態のまま開始しない', () => {
  const session = new PlaySession(3)
  session.setHidden(true, 0)
  session.start()
  assert.equal(session.beginPlaying(500), false)
  session.shuffleMove(7)
  session.beginPlaying(1_000)
  assert.equal(session.elapsedAt(20_000), 0)
  session.setHidden(false, 20_000)
  assert.equal(session.elapsedAt(20_125), 125)
})

test('時間は秒単位・小数点以下2桁で、表示が実時間を追い越さない', () => {
  for (const [ms, value] of [[0, '0.00'], [9, '0.00'], [10, '0.01'], [999, '0.99'], [12_349, '12.34'], [120_000, '120.00']]) {
    assert.equal(formatTime(ms), value)
  }
})
