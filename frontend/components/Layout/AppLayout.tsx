'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useChat, type Message } from 'ai/react'
import { ChatPanel } from './ChatPanel'
import { ContentPanel } from './ContentPanel'
import { BottomSheet } from './BottomSheet'
import { getOrCreateSessionId } from '@/lib/session'
import { tryParseRoomData } from '@/lib/parse-room-data'
import type { ContentView } from '@/lib/types'
import type { SavedFormData } from '@/components/Booking/BookingForm'
import { extractGuestInfo } from '@/lib/extract-guest-info'

const PROACTIVE_NUDGES = [
  'Anh/chị có muốn tôi kiểm tra lịch trống cho phòng vừa xem không?',
  'Tôi có thể so sánh chi tiết hơn giữa các phòng nếu anh/chị cần.',
  'Anh/chị cần thêm thông tin gì để quyết định không?',
  'Tôi có thể lên lịch trình cụ thể cho chuyến đi nếu anh/chị muốn.',
]

export function AppLayout() {
  const [contentView, setContentView]       = useState<ContentView>(null)
  const [prevContentView, setPrevContentView] = useState<ContentView>(null)
  const [savedFormData, setSavedFormData]   = useState<Partial<SavedFormData>>({})
  const contentViewRef = useRef<ContentView>(null)
  contentViewRef.current = contentView

  // User-initiated navigation (chọn phòng): lưu prev để back
  function changeView(next: ContentView) {
    if (next?.type === 'booking_form') setPrevContentView(contentViewRef.current)
    setContentView(next)
  }

  // AI recommendation: ghi đè, reset prev
  function applyAiView(next: ContentView) {
    setPrevContentView(null)
    setContentView(next)
  }

  function goBack() {
    setContentView(prevContentView)
    setPrevContentView(null)
  }

  // Reset về empty state (sau thanh toán)
  function handleNewSearch() {
    setContentView(null)
    setPrevContentView(null)
    setSavedFormData({})
  }

  // Trigger itinerary suggestion in chat after payment success
  function handlePaymentSuccess(city: string, nights: number, adults: number, children: number) {
    append({ role: 'user', content: `__PAYMENT_SUCCESS__${city}:${nights}:${adults}:${children}` })
  }

  const searchParams = useSearchParams()
  const router = useRouter()
  const pendingQueryRef = useRef(searchParams?.get('q') ?? null)

  const [sessionId, setSessionId]   = useState<string | null>(null)
  const [proactiveMsg, setProactiveMsg] = useState<string | null>(null)
  const proactiveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => { setSessionId(getOrCreateSessionId()) }, [])

  // Kế thừa messages từ floating widget (nếu người dùng bấm "Mở rộng ↗")
  const [initialMessages] = useState<Message[]>(() => {
    const WELCOME: Message = {
      id: 'welcome',
      role: 'assistant',
      content: 'Xin chào! Tôi là TripNest AI — trợ lý tư vấn đặt phòng nghỉ dưỡng của bạn. 🌊\n\nBạn đang lên kế hoạch cho chuyến đi nào? Hãy cho tôi biết điểm đến, ngày đi và số người để tôi gợi ý phòng phù hợp nhất nhé!',
    }
    if (typeof window === 'undefined') return [WELCOME]
    try {
      const saved = localStorage.getItem('tripnest_widget_msgs')
      if (saved) {
        const msgs: Message[] = JSON.parse(saved)
        if (msgs.length > 0) {
          localStorage.removeItem('tripnest_widget_msgs')
          return msgs
        }
      }
    } catch {}
    return [WELCOME]
  })

  const { messages, input, setInput, handleInputChange, handleSubmit, isLoading, append } = useChat({
    api: '/api/chat',
    streamProtocol: 'text',
    body: { session_id: sessionId },
    initialMessages,
  })

  // Auto-send query from homepage search widget (?q=...)
  useEffect(() => {
    const q = pendingQueryRef.current
    if (!q || !sessionId) return
    pendingQueryRef.current = null
    append({ role: 'user', content: decodeURIComponent(q) })
    router.replace('/chat', { scroll: false })
  }, [sessionId]) // eslint-disable-line react-hooks/exhaustive-deps

  function handleQuickPrompt(text: string) {
    if (isLoading || !sessionId) return
    append({ role: 'user', content: text })
  }

  // On mount: restore content panel from messages carried over from the widget.
  // Scan backwards so we find the most recent AI message that has a JSON data block —
  // the user may have sent follow-up questions after the room list, so the LAST message
  // often has no JSON even though an earlier one does.
  useEffect(() => {
    for (let i = initialMessages.length - 1; i >= 0; i--) {
      const msg = initialMessages[i]
      if (msg.role !== 'assistant') continue
      const parsed = tryParseRoomData(msg.content)
      if (!parsed) continue
      if (parsed.type === 'itinerary') {
        const itineraryText = msg.content
          .replace(/```json[\s\S]*?```/g, '')
          .replace(/\[AGENT:[^\]]*\]/g, '')
          .replace(/\n{3,}/g, '\n\n')
          .trim()
        applyAiView({ ...parsed, itineraryText })
      } else {
        applyAiView(parsed)
      }
      break  // use the most recent data block; stop scanning
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Proactive check-in: nudge user after 3 min idle when AI has responded
  useEffect(() => {
    if (proactiveTimerRef.current) clearTimeout(proactiveTimerRef.current)
    const lastMsg = messages[messages.length - 1]
    if (isLoading || messages.length <= 1 || lastMsg?.role !== 'assistant') return
    proactiveTimerRef.current = setTimeout(() => {
      const idx = Math.floor(Math.random() * PROACTIVE_NUDGES.length)
      setProactiveMsg(PROACTIVE_NUDGES[idx])
    }, 3 * 60 * 1000)
    return () => { if (proactiveTimerRef.current) clearTimeout(proactiveTimerRef.current) }
  }, [messages, isLoading]) // eslint-disable-line react-hooks/exhaustive-deps

  // Clear proactive message when user sends
  useEffect(() => {
    if (messages[messages.length - 1]?.role === 'user') setProactiveMsg(null)
  }, [messages])

  const prevLoadingRef = useRef(false)
  useEffect(() => {
    const justFinished = prevLoadingRef.current && !isLoading
    prevLoadingRef.current = isLoading
    if (!justFinished) return
    const last = messages[messages.length - 1]
    if (last?.role !== 'assistant') return
    const parsed = tryParseRoomData(last.content)
    if (!parsed) return
    if (parsed.type === 'itinerary') {
      const itineraryText = last.content
        .replace(/```json[\s\S]*?```/g, '')
        .replace(/\[AGENT:[^\]]*\]/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
      applyAiView({ ...parsed, itineraryText })
    } else {
      applyAiView(parsed)
    }
  }, [isLoading, messages])

  // Auto-fill booking form — only after streaming finishes to avoid running on every chunk
  const guestInfo = useMemo(
    () => (!isLoading ? extractGuestInfo(messages) : null),
    [isLoading, messages] // eslint-disable-line react-hooks/exhaustive-deps
  )
  useEffect(() => {
    if (!guestInfo) return
    setSavedFormData((prev) => ({
      ...prev,
      ...(guestInfo.guest_name  && !prev.guest_name  ? { guest_name:  guestInfo.guest_name  } : {}),
      ...(guestInfo.guest_phone && !prev.guest_phone ? { guest_phone: guestInfo.guest_phone } : {}),
      ...(guestInfo.guest_email && !prev.guest_email ? { guest_email: guestInfo.guest_email } : {}),
    }))
  }, [guestInfo])

  const sharedPanelProps = {
    view: contentView,
    sessionId,
    isLoading,
    onViewChange: changeView,
    onBack: prevContentView ? goBack : undefined,
    onNewSearch: handleNewSearch,
    onQuickPrompt: handleQuickPrompt,
    onPaymentSuccess: handlePaymentSuccess,
    savedFormData,
    onFormChange: setSavedFormData,
  }

  return (
    <div className="flex flex-col lg:flex-row h-dvh overflow-hidden bg-white">
      {/* Chat — full width mobile; desktop giới hạn 450px tránh khoảng trắng chết */}
      <div className="flex flex-col lg:w-2/5 lg:min-w-[380px] lg:max-w-[450px] lg:border-r border-gray-200 min-h-0 h-full">
        <ChatPanel
          messages={messages}
          input={input}
          isLoading={isLoading || !sessionId}
          onInputChange={handleInputChange}
          onSubmit={handleSubmit}
          onQuickPrompt={handleQuickPrompt}
          onVoiceResult={setInput}
          proactiveMsg={proactiveMsg}
          onDismissProactive={() => setProactiveMsg(null)}
        />
      </div>

      {/* Content panel — desktop only, chiếm toàn bộ phần còn lại */}
      <div className="hidden lg:flex lg:flex-1 flex-col overflow-y-auto bg-gray-50">
        <ContentPanel {...sharedPanelProps} />
      </div>

      {/* Bottom sheet — mobile/tablet only */}
      <BottomSheet {...sharedPanelProps} />
    </div>
  )
}
