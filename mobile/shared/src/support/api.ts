import { api } from '../api/client'
import { uuid } from '../api/ids'

export type Topic = 'ORDER' | 'PAYMENT' | 'DELIVERY' | 'ACCOUNT' | 'OTHER'
export interface Conversation {
  id: string
  subject: string
  topic: Topic
  status: 'OPEN' | 'ASSIGNED' | 'RESOLVED' | 'CLOSED'
  assigned_operator: { id: string; full_name: string } | null
  order_id: string | null
  order_number: string | null
  last_message_at: string | null
  last_message_preview: string
  requester_unread: number
  created_at: string
}
export interface ChatMessage {
  id: number
  conversation_id: string
  sender_id: string | null
  sender_role: string
  sender_name: string
  kind: 'TEXT' | 'IMAGE' | 'SYSTEM'
  body: string
  has_attachment: boolean
  client_id: string
  created_at: string
}
export interface ConversationDetail { conversation: Conversation; messages: ChatMessage[]; has_more: boolean }

export const supportApi = {
  list: () => api.get<Conversation[]>('/support/conversations/'),
  start: (subject: string, message: string, topic: Topic, orderId?: string | null) =>
    api.post<Conversation>('/support/conversations/', { subject, message, topic, order_id: orderId ?? null }),
  detail: (id: string, before?: number) => api.get<ConversationDetail>(`/support/conversations/${id}/`, before ? { before } : undefined),
  send: (id: string, body: string, clientId = uuid()) => api.post<ChatMessage>(`/support/conversations/${id}/messages/`, { body, client_id: clientId }),
  sendPhoto: (id: string, photo: { uri: string; type?: string; fileName?: string }, body = '') => {
    const form = new FormData()
    form.append('body', body)
    form.append('client_id', uuid())
    form.append('attachment', { uri: photo.uri, type: photo.type ?? 'image/jpeg', name: photo.fileName ?? 'photo.jpg' } as unknown as Blob)
    return api.upload<ChatMessage>(`/support/conversations/${id}/messages/`, form)
  },
  rate: (id: string, rating: number) => api.post<Conversation>(`/support/conversations/${id}/rate/`, { rating }),
}

/** Merge a message into a list: de-duplicated by id and by client_id (optimistic sends), kept in id order. */
export function mergeMessage(list: ChatMessage[], m: ChatMessage): ChatMessage[] {
  if (list.some((x) => x.id === m.id)) return list
  const withoutPending = m.client_id ? list.filter((x) => !(x.id < 0 && x.client_id === m.client_id)) : list
  return [...withoutPending, m].sort((a, b) => (a.id < 0 ? Number.MAX_SAFE_INTEGER : a.id) - (b.id < 0 ? Number.MAX_SAFE_INTEGER : b.id))
}
