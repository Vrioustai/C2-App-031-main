import { useCallback, useEffect, useRef, useState } from 'react'
import { fetch } from 'expo/fetch'
import { API_URL } from './config'
import type { ChatMessage } from './types'

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export interface UseChatResult {
  messages: ChatMessage[]
  isStreaming: boolean
  error: string | null
  sendMessage: (text: string) => Promise<void>
  sessionId: string
}

export function useChat(): UseChatResult {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const sessionIdRef = useRef(`mobile-${makeId()}`)
  // Hàng đợi tin nhắn đến trong lúc đang stream (vd sentinel __PAYMENT_SUCCESS__
  // gửi từ màn booking) — sẽ được gửi ngay khi stream hiện tại kết thúc.
  const queueRef = useRef<string[]>([])

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return
    if (isStreaming) {
      queueRef.current.push(trimmed)
      return
    }

    setError(null)
    const userMsg: ChatMessage = { id: makeId(), role: 'user', content: trimmed }
    const aiMsg: ChatMessage = { id: makeId(), role: 'assistant', content: '' }
    setMessages((prev) => [...prev, userMsg, aiMsg])
    setIsStreaming(true)

    let frame: number | null = null
    try {
      const res = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, session_id: sessionIdRef.current }),
      })
      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`)
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let acc = ''

      // Gom cập nhật theo animation frame: backend đẩy về rất nhiều chunk nhỏ,
      // nhưng ta chỉ cần commit state tối đa 1 lần/frame. Giảm số lần
      // processAiContent/MarkdownLite/FlatList-diff/scroll từ "mỗi chunk" xuống
      // "mỗi frame" → hết khựng mà vẫn cảm giác real-time.
      const commit = () => {
        const current = acc
        setMessages((prev) =>
          prev.map((m) => (m.id === aiMsg.id ? { ...m, content: current } : m))
        )
      }
      let scheduled = false
      const scheduleCommit = () => {
        if (scheduled) return
        scheduled = true
        frame = requestAnimationFrame(() => {
          scheduled = false
          frame = null
          commit()
        })
      }

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        acc += decoder.decode(value, { stream: true })
        scheduleCommit()
      }

      // Flush lần cuối: huỷ frame đang chờ và commit phần còn lại (đảm bảo
      // không mất byte cuối, và content cuối cùng là đầy đủ trước khi
      // isStreaming=false kích hoạt parse JSON → RoomCards).
      if (frame != null) {
        cancelAnimationFrame(frame)
        frame = null
      }
      acc += decoder.decode()
      commit()
    } catch (e) {
      if (frame != null) cancelAnimationFrame(frame)
      setError('Không kết nối được máy chủ. Kiểm tra backend đang chạy và cùng mạng Wi-Fi.')
      setMessages((prev) => prev.filter((m) => m.id !== aiMsg.id || m.content !== ''))
    } finally {
      setIsStreaming(false)
    }
  }, [isStreaming])

  // Khi vừa stream xong và còn tin nhắn trong hàng đợi → gửi tiếp 1 cái.
  useEffect(() => {
    if (!isStreaming && queueRef.current.length > 0) {
      const next = queueRef.current.shift()!
      void sendMessage(next)
    }
  }, [isStreaming, sendMessage])

  return { messages, isStreaming, error, sendMessage, sessionId: sessionIdRef.current }
}
