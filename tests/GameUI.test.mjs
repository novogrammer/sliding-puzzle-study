import assert from 'node:assert/strict'
import test from 'node:test'
import { GameUI } from '../src/GameUI.ts'

// ブラウザーは使わず、UIの状態遷移と登録した操作の振り分けを確認する。
function element() {
  const listeners = new Map()
  return {
    hidden: false, disabled: false, checked: false, textContent: '', value: '', focused: false,
    addEventListener(type, callback) { listeners.set(type, callback) },
    removeEventListener(type, callback) { if (listeners.get(type) === callback) listeners.delete(type) },
    emit(type, target = this) { listeners.get(type)?.({ target }) },
    focus() { this.focused = true },
    setAttribute(name, value) { this[name] = value },
  }
}

function setup() {
  const elements = new Map()
  const sizes = [element(), element()]
  sizes[0].value = '3'
  sizes[1].value = '4'
  const root = {
    dataset: {},
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, element())
      return elements.get(selector)
    },
    querySelectorAll() { return sizes },
  }
  return { root, ui: new GameUI(root), get: selector => elements.get(selector), sizes }
}

test('開始→シャッフル→プレイ→結果→開始で表示と選択を保ち、結果から直接再開しない', () => {
  const { root, ui, get, sizes } = setup()
  let size = 3
  let starts = 0
  let returns = 0
  ui.listen(value => { size = value }, () => {
    starts++
    ui.show('shuffling', size)
  }, () => {
    returns++
    ui.show('ready', size)
  })
  ui.show('ready', size)
  assert.equal(root.dataset.screen, 'ready')
  assert.equal(sizes[0].checked, true)
  assert.equal(get('#size-choices').disabled, false)
  assert.equal(get('#hud').hidden, true)
  sizes[0].checked = false
  sizes[1].checked = true
  get('#size-choices').emit('change', sizes[1])
  get('#game-action').emit('click')
  assert.equal(starts, 1)
  assert.equal(size, 4)
  assert.equal(get('#game-action').hidden, true)
  assert.equal(get('#game-action').disabled, true)
  assert.equal(get('#size-choices').disabled, true)
  get('#game-action').emit('click')
  assert.equal(starts, 1)
  ui.show('playing', size)
  assert.equal(get('#hud').hidden, false)
  assert.equal(get('#result').hidden, true)
  assert.equal(get('#game-action').hidden, true)
  ui.updateTime(12_345)
  assert.equal(get('#elapsed-time').textContent, '12')
  ui.updateTime(12_999)
  assert.equal(get('#elapsed-time').textContent, '12')
  ui.updateTime(13_000)
  assert.equal(get('#elapsed-time').textContent, '13')
  ui.showResult(12_345, 42, size)
  assert.equal(root.dataset.screen, 'result')
  assert.equal(get('#hud').hidden, true)
  assert.equal(get('#result').hidden, false)
  assert.equal(get('#result-time').textContent, '12.34')
  assert.equal(get('#result-moves').textContent, '42')
  assert.equal(get('#result').focused, true)
  assert.equal(get('#game-action').textContent, 'タイトルへ戻る')
  get('#game-action').emit('click')
  assert.equal(returns, 1)
  assert.equal(starts, 1)
  assert.equal(root.dataset.screen, 'ready')
  assert.equal(sizes[1].checked, true)
  assert.equal(get('#game-action').textContent, 'スタート')
  get('#game-action').emit('click')
  assert.equal(starts, 2)
  ui.show('playing', size)
  assert.equal(get('#elapsed-time').textContent, '0')
})

test('プレイ中はサイズ変更せず、リスナーの解除後は操作を通知しない', () => {
  const { ui, get, sizes } = setup()
  let calls = 0
  const unsubscribe = ui.listen(() => calls++, () => calls++, () => calls++)
  ui.show('playing', 3)
  sizes[1].checked = true
  get('#size-choices').emit('change', sizes[1])
  get('#game-action').emit('click')
  assert.equal(calls, 0)
  ui.show('ready', 3)
  unsubscribe()
  get('#game-action').emit('click')
  get('#size-choices').emit('change', sizes[1])
  assert.equal(calls, 0)
})
