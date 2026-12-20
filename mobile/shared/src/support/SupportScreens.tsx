import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import React, { useEffect, useRef, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native'
import { launchCamera } from 'react-native-image-picker'
import { uuid } from '../api/ids'
import { errorMessage } from '../api/errors'
import { useAuth } from '../auth/store'
import { useSocket } from '../realtime/useSocket'
import { Badge, Button, Card, Empty, ErrorView, Input, Loading, Row, Screen, Text } from '../ui/components'
import { formatDateTime, formatTime } from '../ui/format'
import { colors, spacing } from '../ui/theme'
import { mergeMessage, supportApi, type ChatMessage, type Conversation, type Topic } from './api'

const STATUS: Record<Conversation['status'], [string, 'warning' | 'info' | 'success' | 'default']> = {
  OPEN: ['Navbatda', 'warning'], ASSIGNED: ['Operator javob bermoqda', 'info'], RESOLVED: ['Hal qilindi', 'success'], CLOSED: ['Yopilgan', 'default'],
}
export const TOPICS: [Topic, string][] = [['ORDER', 'Buyurtma'], ['PAYMENT', "To'lov"], ['DELIVERY', 'Yetkazish'], ['ACCOUNT', 'Hisob'], ['OTHER', 'Boshqa']]

export function SupportListScreen({ onOpen, onNew }: { onOpen: (id: string) => void; onNew: () => void }) {
  const q = useQuery({ queryKey: ['support'], queryFn: supportApi.list })
  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorView error={q.error} onRetry={q.refetch} />
  return (
    <Screen refreshing={q.isRefetching} onRefresh={q.refetch}>
      <Button title="Yangi murojaat" onPress={onNew} testID="new-conversation" />
      {q.data?.length ? q.data.map((c) => (
        <Card key={c.id} onPress={() => onOpen(c.id)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="subtitle" style={{ flex: 1 }} numberOfLines={1}>{c.subject}</Text>
            {c.requester_unread > 0 ? <Badge label={String(c.requester_unread)} tone="danger" /> : null}
          </Row>
          <Text variant="muted" numberOfLines={1}>{c.last_message_preview}</Text>
          <Row style={{ marginTop: spacing(2), justifyContent: 'space-between' }}>
            <Badge label={STATUS[c.status][0]} tone={STATUS[c.status][1]} />
            <Text variant="small">{formatDateTime(c.last_message_at ?? c.created_at)}</Text>
          </Row>
        </Card>
      )) : <Empty text="Murojaatlar yo'q. Savolingiz bo'lsa, yozing — operator javob beradi." />}
    </Screen>
  )
}

export function NewConversationScreen({ orderId, orderNumber, onCreated }: { orderId?: string; orderNumber?: string; onCreated: (id: string) => void }) {
  const qc = useQueryClient()
  const [topic, setTopic] = useState<Topic>(orderId ? 'ORDER' : 'OTHER')
  const [subject, setSubject] = useState(orderNumber ? `Buyurtma ${orderNumber}` : '')
  const [message, setMessage] = useState('')
  const create = useMutation({
    mutationFn: () => supportApi.start(subject.trim(), message.trim(), topic, orderId),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: ['support'] })
      onCreated(c.id)
    },
  })
  return (
    <Screen>
      <Text variant="small">Mavzu</Text>
      <Row style={{ flexWrap: 'wrap' }}>
        {TOPICS.map(([v, l]) => (
          <Pressable key={v} onPress={() => setTopic(v)} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: topic === v ? colors.primary : colors.border }}>
            <Text style={{ color: topic === v ? '#fff' : colors.text }}>{l}</Text>
          </Pressable>
        ))}
      </Row>
      <Input label="Sarlavha" value={subject} onChangeText={setSubject} maxLength={200} />
      <Input label="Xabar" value={message} onChangeText={setMessage} multiline numberOfLines={5} style={{ minHeight: 120, textAlignVertical: 'top' }} maxLength={4000} />
      {create.error ? <Text variant="error">{errorMessage(create.error)}</Text> : null}
      <Button title="Yuborish" onPress={() => create.mutate()} loading={create.isPending} disabled={!subject.trim() || !message.trim()} />
    </Screen>
  )
}

const isMine = (m: ChatMessage) => m.sender_role === 'CUSTOMER' || m.sender_role === 'COURIER'

export function SupportChatScreen({ conversationId }: { conversationId: string }) {
  const me = useAuth((s) => s.user)
  const qc = useQueryClient()
  const detail = useQuery({ queryKey: ['support', conversationId], queryFn: () => supportApi.detail(conversationId) })
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState('')
  const [typing, setTyping] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const listRef = useRef<FlatList<ChatMessage>>(null)
  const typingTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const lastTypingSent = useRef(0)

  useEffect(() => {
    if (detail.data) setMessages((prev) => detail.data!.messages.reduce(mergeMessage, prev.filter((m) => m.id < 0)))
  }, [detail.data])

  const { connected, send } = useSocket(`/ws/support/${conversationId}/`, (e) => {
    if (e.type === 'support.message' || e.type === 'message.ack') {
      const m = e.payload as ChatMessage
      setMessages((prev) => mergeMessage(prev, m))
      if (!isMine(m)) send({ type: 'read' })
    } else if (e.type === 'support.typing') {
      const p = e.payload as { user_id: string; name: string }
      if (p.user_id !== me?.id) {
        setTyping(p.name)
        clearTimeout(typingTimer.current)
        typingTimer.current = setTimeout(() => setTyping(null), 3000)
      }
    } else if (e.type === 'reconnected') {
      void detail.refetch()
    } else if (e.type === 'error') {
      setError((e.payload as { message?: string }).message ?? 'Xatolik')
    }
  })

  const submit = async () => {
    const body = text.trim()
    if (!body) return
    const clientId = uuid()
    setText('')
    setError(null)
    // Optimistic bubble with a negative id; replaced when the server echoes the same client_id.
    setMessages((prev) => [...prev, { id: -Date.now(), conversation_id: conversationId, sender_id: me?.id ?? null, sender_role: me?.role ?? 'CUSTOMER', sender_name: me?.full_name ?? '', kind: 'TEXT', body, has_attachment: false, client_id: clientId, created_at: new Date().toISOString() }])
    if (!send({ type: 'message.send', body, client_id: clientId })) {
      try {
        const m = await supportApi.send(conversationId, body, clientId)
        setMessages((prev) => mergeMessage(prev, m))
      } catch (e) {
        setError(errorMessage(e))
        setMessages((prev) => prev.filter((m) => m.client_id !== clientId))
        setText(body)
      }
    }
  }

  const sendPhoto = async () => {
    const res = await launchCamera({ mediaType: 'photo', quality: 0.7, maxWidth: 1600, maxHeight: 1600, saveToPhotos: false })
    const asset = res.assets?.[0]
    if (!asset?.uri) return
    try {
      const m = await supportApi.sendPhoto(conversationId, { uri: asset.uri, type: asset.type, fileName: asset.fileName })
      setMessages((prev) => mergeMessage(prev, m))
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  if (detail.isLoading) return <Loading />
  if (detail.error) return <ErrorView error={detail.error} onRetry={detail.refetch} />
  const conv = detail.data!.conversation
  const closed = conv.status === 'CLOSED'

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <View style={{ padding: spacing(3), borderBottomWidth: 1, borderColor: colors.border, backgroundColor: '#fff' }}>
        <Text variant="subtitle" numberOfLines={1}>{conv.subject}</Text>
        <Row>
          <Badge label={STATUS[conv.status][0]} tone={STATUS[conv.status][1]} />
          <Text variant="small">{conv.assigned_operator ? `Operator: ${conv.assigned_operator.full_name}` : 'Operator tez orada ulanadi'}</Text>
          {!connected ? <Text variant="small">· ulanmoqda…</Text> : null}
        </Row>
      </View>
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={{ padding: spacing(3), gap: spacing(2) }}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        renderItem={({ item: m }) =>
          m.kind === 'SYSTEM' ? (
            <Text variant="small" style={{ textAlign: 'center' }}>{m.body}</Text>
          ) : (
            <View style={{ alignSelf: isMine(m) ? 'flex-end' : 'flex-start', maxWidth: '80%', backgroundColor: isMine(m) ? colors.primary : '#fff', borderRadius: 14, padding: spacing(3), opacity: m.id < 0 ? 0.6 : 1 }}>
              {!isMine(m) ? <Text variant="small">{m.sender_name}</Text> : null}
              {m.has_attachment ? <Text style={{ color: isMine(m) ? '#fff' : colors.text }}>📷 Rasm</Text> : null}
              {m.body ? <Text style={{ color: isMine(m) ? '#fff' : colors.text }}>{m.body}</Text> : null}
              <Text style={{ fontSize: 11, color: isMine(m) ? '#e0f2fe' : colors.muted, textAlign: 'right' }}>{m.id < 0 ? 'yuborilmoqda…' : formatTime(m.created_at)}</Text>
            </View>
          )
        }
        ListFooterComponent={typing ? <Text variant="small">{typing} yozmoqda…</Text> : undefined}
      />
      {error ? <Text variant="error" style={{ paddingHorizontal: spacing(3) }}>{error}</Text> : null}
      {conv.status === 'RESOLVED' ? <RateBar conversationId={conversationId} onDone={() => qc.invalidateQueries({ queryKey: ['support'] })} /> : null}
      {closed ? (
        <RateBar conversationId={conversationId} onDone={() => qc.invalidateQueries({ queryKey: ['support'] })} />
      ) : (
        <Row style={{ padding: spacing(2), backgroundColor: '#fff', borderTopWidth: 1, borderColor: colors.border }}>
          <Pressable onPress={sendPhoto} accessibilityLabel="Rasm yuborish" style={{ padding: spacing(2) }}><Text>📷</Text></Pressable>
          <TextInput
            value={text}
            onChangeText={(v) => {
              setText(v)
              const now = Date.now()
              if (now - lastTypingSent.current > 2000) {
                lastTypingSent.current = now
                send({ type: 'typing' })
              }
            }}
            placeholder="Xabar yozing…"
            multiline
            style={{ flex: 1, maxHeight: 120, paddingHorizontal: spacing(3), paddingVertical: spacing(2), borderRadius: 20, backgroundColor: colors.bg }}
            testID="chat-input"
          />
          <Pressable onPress={submit} accessibilityLabel="Yuborish" testID="chat-send" style={{ padding: spacing(2) }}><Text style={{ color: colors.primary, fontWeight: '700' }}>Yuborish</Text></Pressable>
        </Row>
      )}
    </KeyboardAvoidingView>
  )
}

function RateBar({ conversationId, onDone }: { conversationId: string; onDone: () => void }) {
  const [rated, setRated] = useState(false)
  if (rated) return <Text variant="muted" style={{ padding: spacing(4), textAlign: 'center' }}>Rahmat! Bahoyingiz qabul qilindi.</Text>
  return (
    <View style={{ padding: spacing(3), backgroundColor: '#fff', alignItems: 'center' }}>
      <Text variant="muted">Suhbat yopildi. Xizmatni baholang:</Text>
      <Row style={{ marginTop: spacing(2) }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} onPress={async () => { await supportApi.rate(conversationId, n).catch(() => undefined); setRated(true); onDone() }}>
            <Text style={{ fontSize: 28 }}>★</Text>
          </Pressable>
        ))}
      </Row>
    </View>
  )
}
