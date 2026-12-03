import assert from 'node:assert/strict'
import test from 'node:test'
import { BgmPlayer, INTRO_SECONDS, nextBarTime } from '../src/BgmPlayer.ts'
import { SHUFFLE_DURATION_MS, SHUFFLE_PREVIEW_MS } from '../src/shuffle.ts'
import { fakeAudio } from './helpers/fakeAudio.mjs'

function setup() {
  const env = fakeAudio()
  const player = new BgmPlayer(env.context, env.destination, {
    intro: env.buffers['bgm-intro'], loop: env.buffers['bgm-loop'], outro: env.buffers['bgm-outro'],
  })
  return { ...env, player }
}

test('完成画像1秒とシャッフル3秒がイントロ4秒のループ開始に揃う', () => {
  assert.equal(SHUFFLE_PREVIEW_MS, 1_000)
  assert.equal(SHUFFLE_DURATION_MS - SHUFFLE_PREVIEW_MS, 3_000)
  assert.equal(SHUFFLE_DURATION_MS, INTRO_SECONDS * 1_000)
})

test('イントロは自然終了に任せ、開始4秒後に先頭から8秒のループを開始する', () => {
  const { player, context, sources } = setup()
  context.currentTime = 10
  player.start()
  const [intro, loop] = sources
  assert.deepEqual(intro.starts, [[10.02, 0]])
  assert.deepEqual(intro.stops, [])
  assert.deepEqual(loop.starts, [[14.02, 0]])
  assert.equal(loop.loop, true)
  assert.equal(loop.loopStart, 0)
  assert.ok(Math.abs(loop.loopEnd - loop.loopStart - 8) < 1e-12)
  // イントロ完了イベントやフレーム更新を呼ばずにループが予約されている。
  assert.equal(sources.length, 2)
})

test('次の小節境界でアウトロを予約し、ループの4小節終端は待たない', () => {
  const { player, context, sources } = setup()
  player.start()
  context.currentTime = 5
  const when = player.finish()
  assert.equal(when, 6.02)
  assert.deepEqual(sources[2].starts, [[when, 0]])
  assert.equal(sources[1].stops[0][0], when + 0.01)
  assert.ok(when < sources[1].starts[0][0] + 8)
  const outro = sources[2]
  context.currentTime = 5.9
  assert.equal(player.finish(), when)
  assert.equal(sources.length, 3)
  assert.equal(outro.loop, false)
})

test('小節境界はループ開始基準で、直前・境界上・周回後でもずれない', () => {
  assert.equal(nextBarTime(3, 4), 4)
  assert.equal(nextBarTime(5.999, 4), 6)
  assert.equal(nextBarTime(6, 4), 8)
  assert.equal(nextBarTime(14.5, 4), 16)
  assert.equal(nextBarTime(6.02, 4.02), 8.02)
})

test('音声時計が止まると演出の経過時間も止まり、再開後に継続する', () => {
  const { player, context } = setup()
  player.start()
  context.currentTime = 1.02
  assert.equal(player.elapsedSeconds(), 1)
  context.advance(30)
  assert.equal(player.elapsedSeconds(), 1)
  context.state = 'running'
  context.advance(0.5)
  assert.equal(player.elapsedSeconds(), 1.5)
})

test('次のスタートと破棄で、予約中のアウトロも含めて停止・切断する', () => {
  const { player, context, sources } = setup()
  player.start()
  context.currentTime = 3
  player.finish()
  const old = [...sources]
  player.start()
  for (const source of old) {
    assert.deepEqual(source.stops.at(-1), [])
    assert.equal(source.disconnected, true)
    assert.equal(source.onended, null)
  }
  assert.equal(sources.length, 5)
  sources[3].end()
  assert.equal(sources[3].disconnected, true)
  player.stop()
  assert.equal(sources[4].disconnected, true)
  assert.equal(player.elapsedSeconds(), 0)
  assert.equal(player.finish(), undefined)
  player.stop()
})
