'use client'

import { memo, useMemo } from 'react'
import type { Message } from 'ai/react'
import ReactMarkdown from 'react-markdown'
import { cn } from '@/lib/utils'

const PAGE_META: Record<string, { icon: string; label: string }> = {
  '/hotels':     { icon: '🏨', label: 'Khách sạn & Resorts' },
  '/promotions': { icon: '🎁', label: 'Ưu đãi & Khuyến mãi' },
  '/trai-nghiem':{ icon: '🌊', label: 'Trải nghiệm' },
  '/vinclub':    { icon: '⭐', label: 'VinClub' },
  '/meetings':   { icon: '🎪', label: 'Hội họp & Sự kiện' },
  '/news':       { icon: '📰', label: 'Cẩm nang du lịch' },
  '/chat':       { icon: '💬', label: 'Trang chat đầy đủ' },
}

const JSON_BLOCK_RE = /```json\s*[\s\S]*?```/g
// Strip partial ```json blocks that haven't closed yet (during streaming)
const PARTIAL_JSON_BLOCK_RE = /\n?```json[\s\S]*$/
const AGENT_STEP_RE = /\[AGENT: ([^\]]+)\]/g

// Strip bare JSON that starts at the first { containing a known data key.
// Works during streaming (partial JSON) and after completion (full JSON).
const BARE_JSON_START_RE = /\n?\s*\{[\s\S]*?"(?:rooms|booking_ready|itinerary_context|packages_context|combo_context|ai_instruction)"/

function stripBareJson(text: string): string {
  const m = BARE_JSON_START_RE.exec(text)
  if (!m) return text
  return text.slice(0, m.index).trimEnd()
}

interface Processed {
  steps: string[]
  display: string
}

// Tách phần "câu hỏi tiếp theo" ở cuối bubble khỏi phần xác nhận thông tin phía
// trên, để user tập trung vào điều cần trả lời. Chỉ tách block thực sự KẾT THÚC
// bằng "?" — tránh false positive với URL chứa query string hoặc câu hỏi tu từ
// nằm giữa đoạn. Kèm dòng dẫn nhập kết thúc bằng ":" (vd "tôi cần biết thêm:").
const endsWithQuestion = (block: string) => /\?\s*$/.test(block.trim())

function splitQuestionSection(display: string): { main: string; question: string | null } {
  const blocks = display.split(/\n\n+/)
  if (blocks.length < 2 || !endsWithQuestion(blocks[blocks.length - 1])) {
    return { main: display, question: null }
  }
  let start = blocks.length - 1
  while (start > 0 && endsWithQuestion(blocks[start - 1])) start--
  if (start > 0 && /[:：]\s*$/.test(blocks[start - 1].trim())) start--
  if (start === 0) return { main: display, question: null }
  return {
    main: blocks.slice(0, start).join('\n\n'),
    question: blocks.slice(start).join('\n\n'),
  }
}

function processAiContent(content: string): Processed {
  const steps: string[] = []
  const withoutSteps = content.replace(AGENT_STEP_RE, (_, label: string) => {
    steps.push(label)
    return ''
  })
  // 1. Complete ```json...``` blocks (tool result blocks)
  // 2. Partial ```json... still streaming (no closing ```)
  // 3. Bare JSON objects the AI emits directly
  const display = stripBareJson(
    withoutSteps.replace(JSON_BLOCK_RE, '').replace(PARTIAL_JSON_BLOCK_RE, '')
  )
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return { steps, display }
}

const MD_COMPONENTS = {
  p: ({ children }: { children?: React.ReactNode }) => <p className="mb-2 last:mb-0">{children}</p>,
  strong: ({ children }: { children?: React.ReactNode }) => <strong className="font-semibold">{children}</strong>,
  h2: ({ children }: { children?: React.ReactNode }) => <h2 className="font-bold text-base mt-3 mb-1 first:mt-0">{children}</h2>,
  h3: ({ children }: { children?: React.ReactNode }) => <h3 className="font-semibold mt-2 mb-1 first:mt-0">{children}</h3>,
  ul: ({ children }: { children?: React.ReactNode }) => <ul className="list-disc list-inside space-y-0.5 mb-2">{children}</ul>,
  ol: ({ children }: { children?: React.ReactNode }) => <ol className="list-decimal list-inside space-y-0.5 mb-2">{children}</ol>,
  li: ({ children }: { children?: React.ReactNode }) => <li className="leading-relaxed">{children}</li>,
  table: ({ children }: { children?: React.ReactNode }) => (
    <div className="overflow-x-auto my-2">
      <table className="text-xs border-collapse w-full">{children}</table>
    </div>
  ),
  thead: ({ children }: { children?: React.ReactNode }) => <thead className="bg-gray-50">{children}</thead>,
  th: ({ children }: { children?: React.ReactNode }) => <th className="border border-gray-200 px-3 py-1.5 text-left font-semibold">{children}</th>,
  td: ({ children }: { children?: React.ReactNode }) => <td className="border border-gray-200 px-3 py-1.5">{children}</td>,
  hr: () => <hr className="my-2 border-gray-200" />,
  code: ({ children }: { children?: React.ReactNode }) => <code className="bg-gray-100 rounded px-1 text-xs font-mono">{children}</code>,
  a: ({ href, children }: { href?: string; children?: React.ReactNode }) => {
    const isInternal = href?.startsWith('/')
    if (isInternal) {
      const meta = PAGE_META[href!]
      return (
        <a
          href={href}
          className="inline-flex items-center gap-1.5 mt-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#0a1f3d] text-white hover:bg-[#c9a84c] transition-colors no-underline"
        >
          {meta?.icon && <span>{meta.icon}</span>}
          {meta?.label ?? String(children)}
          <svg className="w-3 h-3 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </a>
      )
    }
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline hover:text-blue-800">
        {children}
      </a>
    )
  },
}

interface MessageBubbleProps {
  message: Message
  isStreaming?: boolean
}

function Spinner() {
  return (
    <svg className="w-3 h-3 flex-none animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )
}

// memo: lịch sử chat re-render theo từng chunk stream — bubble đã hoàn thành
// có props không đổi nên bỏ qua toàn bộ regex + 2 cây ReactMarkdown bên trong.
export const MessageBubble = memo(function MessageBubble({ message, isStreaming = false }: MessageBubbleProps) {
  const isUser = message.role === 'user'

  const processed = useMemo(
    () => (isUser ? null : processAiContent(message.content)),
    [isUser, message.content],
  )
  // Khi đang stream, không tách câu hỏi — tránh layout nhảy theo từng chunk
  const split = useMemo(() => {
    if (!processed) return null
    return isStreaming
      ? { main: processed.display, question: null }
      : splitQuestionSection(processed.display)
  }, [processed, isStreaming])

  if (isUser) {
    if (message.content.startsWith('__PAYMENT_SUCCESS__')) return null
    return (
      <div className="flex gap-2 justify-end">
        <div className="max-w-[78%] rounded-2xl rounded-br-sm px-4 py-2.5 text-sm leading-relaxed bg-primary-600 text-white whitespace-pre-wrap break-words">
          {message.content}
        </div>
      </div>
    )
  }

  const { steps, display } = processed!
  const { main, question } = split!

  // When streaming: last step is in-progress, rest are done
  const completedSteps = isStreaming && steps.length > 0 ? steps.slice(0, -1) : steps
  const activeStep = isStreaming && steps.length > 0 ? steps[steps.length - 1] : null
  const isThinking = isStreaming && steps.length === 0 && display === ''

  return (
    <div className="flex gap-2 justify-start">
      <div className="flex-none w-7 h-7 rounded-full bg-primary-600 flex items-center justify-center text-white text-xs font-bold mt-1">
        T
      </div>

      <div className="max-w-[78%] flex flex-col gap-1.5">
        {/* Initial thinking — before any steps or text arrive */}
        {isThinking && (
          <div className="flex items-center gap-2 text-xs text-blue-600 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1.5 w-fit">
            <Spinner />
            AI đang xử lý...
          </div>
        )}

        {/* Agent step chips */}
        {(completedSteps.length > 0 || activeStep) && (
          <div className="flex flex-col gap-1">
            {completedSteps.map((step, i) => (
              <div
                key={i}
                className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 w-fit"
              >
                <svg className="w-3 h-3 flex-none text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                {step}
              </div>
            ))}
            {activeStep && (
              <div className="flex items-center gap-1.5 text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1 w-fit">
                <Spinner />
                {activeStep}
              </div>
            )}
          </div>
        )}

        {/* Main message bubble */}
        {display && (
          <div className="rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm leading-relaxed bg-white border border-gray-100 text-gray-800 shadow-sm break-words">
            <ReactMarkdown components={MD_COMPONENTS}>{main}</ReactMarkdown>
            {/* Câu hỏi tiếp theo — tách khối để user tập trung trả lời */}
            {question && (
              <div className="mt-3 pt-2.5 border-t border-gray-100">
                <ReactMarkdown components={MD_COMPONENTS}>{question}</ReactMarkdown>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
})
