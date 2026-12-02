import { formatTime } from './PlaySession.ts'
import type { BoardSize } from './puzzle.ts'
import { isBoardSize } from './puzzle.ts'
import type { PlayPhase } from './PlaySession.ts'

export class GameUI {
  private readonly root: HTMLElement
  private readonly title: HTMLElement
  private readonly choices: HTMLFieldSetElement
  private readonly sizes: HTMLInputElement[]
  private readonly hud: HTMLElement
  private readonly time: HTMLElement
  private readonly result: HTMLElement
  private readonly resultTime: HTMLElement
  private readonly resultMoves: HTMLElement
  private readonly button: HTMLButtonElement
  private readonly preview: HTMLElement
  private readonly status: HTMLElement
  private phase: PlayPhase = 'ready'

  constructor(root: HTMLElement) {
    this.root = root
    this.title = root.querySelector('#game-title')!
    this.choices = root.querySelector('#size-choices')!
    this.sizes = [...root.querySelectorAll<HTMLInputElement>('input[name="board-size"]')]
    this.hud = root.querySelector('#hud')!
    this.time = root.querySelector('#elapsed-time')!
    this.result = root.querySelector('#result')!
    this.resultTime = root.querySelector('#result-time')!
    this.resultMoves = root.querySelector('#result-moves')!
    this.button = root.querySelector('#game-action')!
    this.preview = root.querySelector('.preview')!
    this.status = root.querySelector('#game-status')!
  }

  listen(onSize: (size: BoardSize) => void, onStart: () => void, onReturn: () => void): () => void {
    const change = (event: Event) => {
      const input = event.target as HTMLInputElement
      const size = Number(input.value)
      if (this.phase === 'ready' && input.checked && isBoardSize(size)) onSize(size)
    }
    const click = () => {
      if (this.button.disabled) return
      if (this.phase === 'ready') onStart()
      else if (this.phase === 'result') onReturn()
    }
    this.choices.addEventListener('change', change)
    this.button.addEventListener('click', click)
    return () => {
      this.choices.removeEventListener('change', change)
      this.button.removeEventListener('click', click)
    }
  }

  show(phase: PlayPhase, size: BoardSize) {
    this.phase = phase
    this.root.dataset.screen = phase
    this.title.hidden = phase === 'playing'
    this.title.textContent = phase === 'result' ? 'クリア'
      : phase === 'shuffling' ? 'シャッフル中' : 'スライディングパズル'
    this.choices.hidden = phase !== 'ready'
    this.choices.disabled = phase !== 'ready'
    for (const input of this.sizes) input.checked = Number(input.value) === size
    this.hud.hidden = phase !== 'playing'
    this.result.hidden = phase !== 'result'
    this.preview.hidden = phase === 'ready'
    this.button.hidden = phase !== 'ready' && phase !== 'result'
    this.button.disabled = phase !== 'ready' && phase !== 'result'
    this.button.textContent = phase === 'result' ? 'タイトルへ戻る' : 'スタート'
    this.status.textContent = phase === 'shuffling' ? 'シャッフル中'
      : phase === 'playing' ? 'スタート' : phase === 'result' ? 'クリア' : ''
    this.root.querySelector('#game')!.setAttribute('aria-label',
      phase === 'ready' || phase === 'result' ? '完成したパズル画像' : `${size}×${size}のパズル`)
    if (phase === 'playing') this.updateTime(0)
    if (phase === 'result') this.result.focus({ preventScroll: true })
    if (phase === 'ready') this.button.focus({ preventScroll: true })
  }

  updateTime(elapsedMs: number) {
    const text = String(Math.floor(elapsedMs / 1000))
    if (this.time.textContent !== text) this.time.textContent = text
  }

  showResult(elapsedMs: number, moves: number, size: BoardSize) {
    this.resultTime.textContent = formatTime(elapsedMs)
    this.resultMoves.textContent = String(moves)
    this.show('result', size)
  }
}
