import { configure, RealtimeSocket, tokens } from '../src'

class FakeWS {
  static instances: FakeWS[] = []
  static OPEN = 1
  readyState = 0
  sent: string[] = []
  onopen?: () => void
  onclose?: (e: { code: number }) => void
  onmessage?: (e: { data: string }) => void
  constructor(public url: string) {
    FakeWS.instances.push(this)
  }
  send(d: string) { this.sent.push(d) }
  close() { this.onclose?.({ code: 1000 }) }
  open() { this.readyState = 1; this.onopen?.() }
}

beforeEach(() => {
  jest.useFakeTimers()
  FakeWS.instances = []
  ;(globalThis as unknown as { WebSocket: unknown }).WebSocket = FakeWS
  configure({ apiUrl: 'https://api.test/api/v1', wsUrl: 'wss://api.test', app: 'courier' })
  tokens.setAccess('tok')
})
afterEach(() => jest.useRealTimers())

test('connects with the token, delivers events and reconnects after a drop', () => {
  const s = new RealtimeSocket('/ws/courier/')
  const events: string[] = []
  s.on((e) => events.push(e.type))
  s.start()
  const first = FakeWS.instances[0]
  expect(first.url).toBe('wss://api.test/ws/courier/?token=tok')
  first.open()
  expect(s.connected).toBe(true)
  first.onmessage?.({ data: JSON.stringify({ type: 'offer.new', payload: {} }) })
  first.onmessage?.({ data: JSON.stringify({ type: 'pong', payload: {} }) })
  expect(events).toEqual(['offer.new'])

  first.onclose?.({ code: 1006 })
  expect(s.connected).toBe(false)
  jest.advanceTimersByTime(30000)
  const second = FakeWS.instances[1]
  expect(second).toBeDefined()
  second.open()
  expect(events).toContain('reconnected')
  s.stop()
})

test('does not reconnect after a 4403 (forbidden) close', () => {
  const s = new RealtimeSocket('/ws/courier/')
  s.start()
  FakeWS.instances[0].onclose?.({ code: 4403 })
  jest.advanceTimersByTime(60000)
  expect(FakeWS.instances).toHaveLength(1)
  s.stop()
})
