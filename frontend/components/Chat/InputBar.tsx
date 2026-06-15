'use client'

import { useRef, useEffect } from 'react'
import { Mic, MicOff, Send } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useVoiceInput } from '@/lib/use-voice-input'

interface InputBarProps {
  value: string
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void
  onVoiceResult?: (text: string) => void
  disabled?: boolean
}

export function InputBar({ value, onChange, onSubmit, onVoiceResult, disabled }: InputBarProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const { status: voiceStatus, toggle: toggleVoice } = useVoiceInput((text) => {
    onVoiceResult?.(text)
    // Focus textarea so user can review/edit before sending
    setTimeout(() => textareaRef.current?.focus(), 50)
  })

  // Auto-grow: reset về auto rồi set scrollHeight để tránh nhảy
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`
  }, [value])

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Enter gửi, Shift+Enter xuống dòng
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (!disabled && value.trim()) {
        e.currentTarget.form?.requestSubmit()
      }
    }
  }

  const isListening = voiceStatus === 'listening'
  const showMic = voiceStatus !== 'unsupported'

  return (
    <form
      onSubmit={onSubmit}
      className="flex items-end gap-2 px-4 py-3 border-t border-gray-100 bg-white"
    >
      <textarea
        ref={textareaRef}
        rows={1}
        value={value}
        onChange={onChange}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        placeholder={isListening ? 'Đang nghe...' : 'Nhập tin nhắn... (Shift+Enter để xuống dòng)'}
        className={cn(
          'flex-1 rounded-2xl px-4 py-2 text-sm border resize-none overflow-hidden',
          'focus:outline-none focus:ring-1',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          'bg-gray-50 leading-relaxed transition-colors',
          isListening
            ? 'border-red-300 focus:border-red-400 focus:ring-red-300'
            : 'border-gray-200 focus:border-primary-500 focus:ring-primary-500'
        )}
        autoFocus
      />

      {showMic && (
        <button
          type="button"
          onClick={toggleVoice}
          disabled={disabled}
          className={cn(
            'relative flex-none w-9 h-9 rounded-full flex items-center justify-center mb-0.5 transition-colors',
            'disabled:opacity-40 disabled:cursor-not-allowed',
            isListening
              ? 'bg-red-500 text-white'
              : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
          )}
          aria-label={isListening ? 'Dừng ghi âm' : 'Nói chuyện với AI'}
        >
          {isListening && (
            <span className="absolute inset-0 rounded-full bg-red-400 animate-ping opacity-60" />
          )}
          {isListening ? <MicOff size={16} className="relative z-10" /> : <Mic size={16} />}
        </button>
      )}

      <button
        type="submit"
        disabled={disabled || !value.trim()}
        className={cn(
          'flex-none w-9 h-9 rounded-full bg-primary-600 text-white mb-0.5',
          'flex items-center justify-center',
          'hover:bg-primary-700 transition-colors',
          'disabled:opacity-40 disabled:cursor-not-allowed'
        )}
        aria-label="Gửi tin nhắn"
      >
        <Send size={16} />
      </button>
    </form>
  )
}
