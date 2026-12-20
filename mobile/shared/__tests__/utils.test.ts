import { backoffDelay, distanceMeters, formatMoney, mergeMessage, normalizeUzPhone, uuid, type ChatMessage } from '../src'

const msg = (id: number, client_id = ''): ChatMessage => ({
  id, conversation_id: 'c', sender_id: 'u', sender_role: 'CUSTOMER', sender_name: 'A', kind: 'TEXT', body: String(id), has_attachment: false, client_id, created_at: '',
})

describe('helpers', () => {
  it('formats money with thin grouping', () => {
    expect(formatMoney('125000.00')).toBe("125 000 so'm")
    expect(formatMoney(null)).toBe('—')
  })
  it('normalises Uzbek phone numbers', () => {
    expect(normalizeUzPhone('90 123 45 67')).toBe('+998901234567')
    expect(normalizeUzPhone('+998 (90) 123-45-67')).toBe('+998901234567')
  })
  it('creates v4 uuids', () => {
    const id = uuid()
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(uuid()).not.toBe(id)
  })
  it('computes distances', () => {
    const d = distanceMeters({ latitude: 41.311, longitude: 69.279 }, { latitude: 41.312, longitude: 69.279 })
    expect(Math.round(d)).toBe(111)
  })
  it('caps reconnect backoff at 30s', () => {
    for (let i = 0; i < 20; i++) {
      expect(backoffDelay(i)).toBeLessThanOrEqual(30000)
      expect(backoffDelay(i)).toBeGreaterThan(0)
    }
  })
})

describe('mergeMessage', () => {
  it('deduplicates and replaces optimistic messages by client_id', () => {
    let list = [msg(1), msg(-5, 'tmp')]
    list = mergeMessage(list, msg(2, 'tmp'))
    expect(list.map((m) => m.id)).toEqual([1, 2])
    list = mergeMessage(list, msg(2, 'tmp'))
    expect(list).toHaveLength(2)
  })
  it('keeps pending messages last', () => {
    const list = mergeMessage([msg(-1, 'p')], msg(3))
    expect(list.map((m) => m.id)).toEqual([3, -1])
  })
})
