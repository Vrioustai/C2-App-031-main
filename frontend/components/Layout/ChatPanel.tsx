'use client'

import { useEffect, useRef, useMemo } from 'react'
import Link from 'next/link'
import type { Message } from 'ai/react'
import { MessageBubble } from '@/components/Chat/MessageBubble'
import { InputBar } from '@/components/Chat/InputBar'
import { getQuickReplies } from '@/lib/quick-replies'

interface ChatPanelProps {
  messages: Message[]
  input: string
  isLoading: boolean
  onInputChange: React.ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void
  onQuickPrompt?: (text: string) => void
  onVoiceResult?: (text: string) => void
  proactiveMsg?: string | null
  onDismissProactive?: () => void
}

export function ChatPanel({
  messages,
  input,
  isLoading,
  onInputChange,
  onSubmit,
  onQuickPrompt,
  onVoiceResult,
  proactiveMsg,
  onDismissProactive,
}: ChatPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Quick replies: context-aware, lọc topics đã answered
  // useMemo: tránh quét regex toàn bộ hội thoại mỗi keystroke trong ô input
  const lastMsg = messages[messages.length - 1]
  const quickReplies = useMemo(
    () =>
      !isLoading && lastMsg?.role === 'assistant'
        ? getQuickReplies(messages)
        : [],
    [messages, isLoading], // eslint-disable-line react-hooks/exhaustive-deps
  )

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex-none px-4 py-3 border-b border-gray-100 bg-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white text-sm font-bold">
              T
            </div>
            <div>
              <p className="font-semibold text-sm text-gray-900">TripNest AI</p>
              <p className="text-xs text-green-500">● Trực tuyến 24/7</p>
            </div>
          </div>
          <Link
            href="/"
            aria-label="Về trang chủ"
            title="Về trang chủ"
            className="w-10 h-10 -mr-2 flex items-center justify-center rounded-full text-gray-500 hover:text-primary-600 hover:bg-gray-100 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                d="M3 12l9-8 9 8M5 10v10a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1V10" />
            </svg>
          </Link>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto chat-scroll px-4 py-4 space-y-4">
        {messages.map((m, idx) => (
          <MessageBubble
            key={m.id}
            message={m}
            isStreaming={isLoading && idx === messages.length - 1 && m.role === 'assistant'}
          />
        ))}

        {/* 3-dot only for the brief moment before assistant message appears */}
        {isLoading && messages[messages.length - 1]?.role === 'user' && (
          <div className="flex items-center gap-1 text-gray-400 text-sm px-2">
            <span className="animate-bounce [animation-delay:0ms]">●</span>
            <span className="animate-bounce [animation-delay:150ms]">●</span>
            <span className="animate-bounce [animation-delay:300ms]">●</span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Quick reply chips sau câu hỏi AI */}
      {quickReplies.length > 0 && onQuickPrompt && (
        <div className="flex-none px-4 py-2 flex flex-wrap gap-2 border-t border-gray-50">
          {quickReplies.map((r) => (
            <button
              key={r}
              onClick={() => onQuickPrompt(r)}
              className="text-xs px-3 py-1.5 rounded-full border border-primary-200 text-primary-700 bg-primary-50 hover:bg-primary-100 transition-colors whitespace-nowrap"
            >
              {r}
            </button>
          ))}
        </div>
      )}

      {/* Quick prompt chips — chỉ hiện khi chưa có hội thoại */}
      {messages.length <= 1 && !isLoading && onQuickPrompt && (
        <div className="flex-none px-4 pb-2 flex flex-wrap gap-2">
          {INITIAL_PROMPTS.map((p) => (
            <button
              key={p}
              onClick={() => onQuickPrompt(p)}
              className="text-xs px-3 py-1.5 rounded-full border border-primary-200 text-primary-700 bg-primary-50 hover:bg-primary-100 transition-colors whitespace-nowrap"
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Proactive AI nudge — appears after 3 min user idle */}
      {proactiveMsg && (
        <div className="flex-none px-4 pb-2">
          <div className="flex items-start gap-2 bg-primary-50 border border-primary-100 rounded-xl px-3 py-2.5">
            <span className="text-base flex-none">💬</span>
            <p className="text-xs text-primary-700 flex-1 leading-relaxed">{proactiveMsg}</p>
            <button
              onClick={onDismissProactive}
              className="text-primary-400 hover:text-primary-600 flex-none text-xs ml-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Input */}
      <div className="flex-none">
        <InputBar
          value={input}
          onChange={onInputChange as React.ChangeEventHandler<HTMLTextAreaElement>}
          onSubmit={onSubmit}
          onVoiceResult={onVoiceResult}
          disabled={isLoading}
        />
      </div>
    </div>
  )
}

const INITIAL_PROMPTS = [
  'Gia đình 4 người, ngân sách 10 triệu 3 đêm',
  'Phòng honeymoon lãng mạn có hồ bơi',
  'So sánh các phòng gia đình',
  'Phòng có hồ bơi riêng (villa)',
]
