import { useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { RealtimeSocket, type WsEvent } from './socket'

/**
 * Screen-scoped socket. Disconnects while the app is in the background and
 * reconnects (emitting `reconnected`) when it returns to the foreground.
 */
export function useSocket(path: string | null, onEvent: (e: WsEvent) => void) {
  const [connected, setConnected] = useState(false)
  const socketRef = useRef<RealtimeSocket | null>(null)
  const handler = useRef(onEvent)
  useEffect(() => {
    handler.current = onEvent
  })

  useEffect(() => {
    if (!path) return
    const socket = new RealtimeSocket(path)
    socketRef.current = socket
    const offEvent = socket.on((e) => handler.current(e))
    const offState = socket.onState(setConnected)
    socket.start()
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        socket.start()
        handler.current({ type: 'reconnected', payload: null })
      } else if (state === 'background') socket.stop()
    })
    return () => {
      sub.remove()
      offEvent()
      offState()
      socket.stop()
      socketRef.current = null
    }
  }, [path])

  return { connected, send: (data: unknown) => socketRef.current?.send(data) ?? false }
}
