export function fakeAudio() {
  const sources = []
  const gains = []
  const played = []
  const stoppedKeys = []
  const buffers = {
    'bgm-intro': { duration: 4.056 },
    'bgm-loop': { duration: 8.064 },
    'bgm-outro': { duration: 4.056 },
  }
  const context = {
    currentTime: 0,
    state: 'suspended',
    async resume() { this.state = 'running' },
    async suspend() { this.state = 'suspended' },
    advance(seconds) { if (this.state === 'running') this.currentTime += seconds },
    createBufferSource() {
      const source = {
        starts: [], stops: [], disconnected: false, loop: false,
        connect(target) { this.target = target },
        disconnect() { this.disconnected = true },
        start(...args) { this.starts.push(args) },
        stop(...args) { this.stops.push(args) },
        end() { this.onended?.() },
      }
      sources.push(source)
      return source
    },
    createGain() {
      const node = {
        disconnected: false,
        gain: {
          events: [], value: 1,
          setValueAtTime(value, when) { this.events.push(['set', value, when]) },
          linearRampToValueAtTime(value, when) { this.events.push(['ramp', value, when]) },
        },
        connect(target) { this.target = target },
        disconnect() { this.disconnected = true },
      }
      gains.push(node)
      return node
    },
  }
  const destination = {}
  const manager = {
    context, destination, pauseOnBlur: true,
    play(key, config) { played.push([key, config]); return true },
    stopByKey(key) { stoppedKeys.push(key) },
  }
  const cache = { get: key => buffers[key] }
  return { context, destination, buffers, manager, cache, sources, gains, played, stoppedKeys }
}
