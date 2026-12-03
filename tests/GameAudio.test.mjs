import assert from 'node:assert/strict'
import test from 'node:test'
import { GameAudio } from '../src/GameAudio.ts'
import { fakeAudio } from './helpers/fakeAudio.mjs'

test('ユーザー操作から音を解除し、非表示中は音声時計と効果音を止める', async () => {
  const env = fakeAudio()
  const audio = new GameAudio(env.manager, env.cache)
  assert.equal(env.manager.pauseOnBlur, false)
  assert.equal(await audio.start(), true)
  assert.equal(env.context.state, 'running')
  env.context.advance(1.02)
  assert.equal(audio.elapsedMs(), 1_000)
  audio.playMove()
  assert.equal(env.played.length, 1)
  assert.equal(env.played[0][0], 'piece-move')
  await audio.setHidden(true)
  env.context.advance(60)
  assert.equal(audio.elapsedMs(), 1_000)
  audio.playMove()
  assert.equal(env.played.length, 1)
  await audio.setHidden(false)
  env.context.advance(0.5)
  assert.equal(audio.elapsedMs(), 1_500)
  audio.destroy()
  assert.equal(env.sources.every(source => source.disconnected), true)
})

test('タイトルへ戻る通知なしでアウトロ予約を保ち、次のスタートで前回を停止する', async () => {
  const env = fakeAudio()
  const audio = new GameAudio(env.manager, env.cache)
  await audio.start()
  env.context.currentTime = 5
  audio.finish()
  const old = [...env.sources]
  const scheduledStop = old[1].stops[0][0]
  env.context.currentTime = 5.5
  assert.equal(old[1].stops[0][0], scheduledStop)
  await audio.start()
  assert.equal(old.every(source => source.disconnected), true)
  assert.deepEqual(old[2].stops.at(-1), [])
  assert.equal(env.sources.length, 5)
  audio.destroy()
})

test('素早い非表示・復帰でも最後の状態に従い、保留中の開始を破棄できる', async () => {
  const env = fakeAudio()
  const audio = new GameAudio(env.manager, env.cache)
  await audio.start()
  const hidden = audio.setHidden(true)
  const visible = audio.setHidden(false)
  await Promise.all([hidden, visible])
  assert.equal(env.context.state, 'running')
  let resume
  env.context.resume = () => new Promise(resolve => { resume = resolve })
  const start = audio.start()
  audio.destroy()
  resume()
  assert.equal(await start, false)
  assert.equal(env.sources.length, 2)
  assert.equal(await audio.start(), false)
})

test('再生制限の解除に失敗しても開始処理を拒否状態のまま残さない', async () => {
  const env = fakeAudio()
  env.context.resume = async () => { throw new Error('Not allowed') }
  const audio = new GameAudio(env.manager, env.cache)
  assert.equal(await audio.start(), false)
  assert.equal(audio.elapsedMs(), undefined)
  assert.equal(env.sources.length, 0)
  audio.destroy()
})
