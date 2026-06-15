'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useEffect, useRef, useMemo } from 'react'
import { useChat } from 'ai/react'
import { cn } from '@/lib/utils'
import { getOrCreateSessionId } from '@/lib/session'
import { getQuickReplies } from '@/lib/quick-replies'

const WIDGET_MSGS_KEY = 'tripnest_widget_msgs'

const WELCOME = 'Xin chào! 👋 Tôi là **TripNest AI**. Tôi có thể tư vấn đặt phòng, gợi ý lịch trình, kiểm tra giá và nhiều hơn nữa. Bạn cần giúp gì hôm nay?'

const QUICK_CHIPS = [
  'Tìm phòng cho 2 người, view biển',
  'Gói gia đình có trẻ em',
  'Phòng honeymoon đặc biệt',
  'Giá phòng từ 2 triệu/đêm',
]

// Global trigger — các component khác gọi window.dispatchEvent(new CustomEvent('tripnest:openchat'))
export function openFloatingChat(preMessage?: string) {
  window.dispatchEvent(new CustomEvent('tripnest:openchat', { detail: { msg: preMessage ?? '' } }))
}

// ─── Nav items ────────────────────────────────────────────────────────────────
const LEFT_NAV = [
  { label: 'Khách sạn',           href: '/hotels' },
  { label: 'Trải nghiệm',         href: '/trai-nghiem' },
  { label: 'Ưu đãi khuyến mãi',   href: '/promotions' },
]

const RIGHT_NAV = [
  { label: 'News',    href: '/news' },
  { label: 'Hội họp', href: '/meetings' },
  { label: 'VinClub', href: '/vinclub' },
]

const DRAWER_NAV = [
  { label: 'Khách sạn',           href: '/hotels' },
  { label: 'Trải nghiệm',         href: '/trai-nghiem' },
  { label: 'Ưu đãi khuyến mãi',   href: '/promotions' },
  { label: 'News',                 href: '/news' },
  { label: 'Hội họp',             href: '/meetings' },
  { label: 'VinClub',             href: '/vinclub' },
]

// ─── Component ────────────────────────────────────────────────────────────────
export function Navbar() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [scrolled, setScrolled]     = useState(false)
  const [hidden, setHidden]         = useState(false)
  const lastY    = useRef(0)
  const accumulated = useRef(0)

  useEffect(() => {
    function onScroll() {
      const y = window.scrollY
      const delta = y - lastY.current
      lastY.current = y

      setScrolled(y > 60)

      // Reset accumulated delta khi đổi chiều cuộn
      if ((delta > 0) !== (accumulated.current > 0)) accumulated.current = 0
      accumulated.current += delta

      if (y < 80) {
        // Đầu trang — luôn hiện
        setHidden(false)
      } else if (accumulated.current > 60) {
        // Cuộn xuống đủ 60px → ẩn
        setHidden(true)
        setDrawerOpen(false)
        accumulated.current = 0
      } else if (accumulated.current < -30) {
        // Cuộn lên đủ 30px → hiện lại
        setHidden(false)
        accumulated.current = 0
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Khoá scroll body khi drawer mở
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [drawerOpen])

  const navTextClass = scrolled ? 'text-gray-800' : 'text-white'
  const navHoverClass = scrolled ? 'hover:text-primary-600' : 'hover:text-white/70'

  return (
    <>
      {/* ── Header bar ── */}
      <header
        className={cn(
          'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
          scrolled
            ? 'bg-white/98 backdrop-blur-md shadow-md'
            : 'bg-gradient-to-b from-black/50 to-transparent',
          hidden ? '-translate-y-full' : 'translate-y-0',
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center relative">

          {/* ── Hamburger ── */}
          <button
            onClick={() => setDrawerOpen(true)}
            aria-label="Mở menu"
            className={cn(
              'flex flex-col justify-center gap-[5px] w-8 h-8 shrink-0 group',
              navTextClass,
            )}
          >
            <span className={cn(
              'block h-[2px] w-6 rounded-full transition-colors',
              scrolled ? 'bg-gray-800 group-hover:bg-primary-600' : 'bg-white group-hover:bg-white/70',
            )} />
            <span className={cn(
              'block h-[2px] w-6 rounded-full transition-colors',
              scrolled ? 'bg-gray-800 group-hover:bg-primary-600' : 'bg-white group-hover:bg-white/70',
            )} />
            <span className={cn(
              'block h-[2px] w-4 rounded-full transition-colors',
              scrolled ? 'bg-gray-800 group-hover:bg-primary-600' : 'bg-white group-hover:bg-white/70',
            )} />
          </button>

          {/* ── Left nav — ẩn trên mobile, dồn về sát logo giữa ── */}
          <nav className="hidden lg:flex items-center gap-12 flex-1 justify-end pr-20">
            {LEFT_NAV.map(link => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'relative text-sm font-medium tracking-wide whitespace-nowrap transition-colors',
                  'after:absolute after:left-0 after:-bottom-1.5 after:h-[2px] after:w-0 after:rounded-full after:bg-[#c9a84c] after:transition-all after:duration-300 hover:after:w-full',
                  navTextClass, navHoverClass,
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* ── Logo — tuyệt đối giữa ── */}
          <Link href="/" className="absolute left-1/2 -translate-x-1/2 flex items-center shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={scrolled ? '/vp-logo-blue.svg' : '/vp-logo-white.svg'}
              alt="TripNest"
              width={110}
              height={63}
              className="h-14 w-auto"
            />
          </Link>

          {/* ── Right nav — links sát logo, nút Đặt ngay giữ góc phải ── */}
          <nav className="hidden lg:flex items-center gap-12 flex-1 pl-20">
            {RIGHT_NAV.map(link => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'relative text-sm font-medium tracking-wide whitespace-nowrap transition-colors',
                  'after:absolute after:left-0 after:-bottom-1.5 after:h-[2px] after:w-0 after:rounded-full after:bg-[#c9a84c] after:transition-all after:duration-300 hover:after:w-full',
                  navTextClass, navHoverClass,
                )}
              >
                {link.label}
              </Link>
            ))}
            <button
              onClick={() => openFloatingChat('Tôi muốn đặt phòng')}
              className={cn(
                'ml-auto text-sm font-bold px-5 py-2 rounded-full transition-all whitespace-nowrap border',
                scrolled
                  ? 'bg-primary-600 text-white border-primary-600 hover:bg-primary-700'
                  : 'bg-white text-primary-900 border-white hover:bg-white/90',
              )}
            >
              Đặt ngay
            </button>
          </nav>

          {/* ── Mobile: chỉ hiện "Đặt ngay" ── */}
          <button
            onClick={() => openFloatingChat('Tôi muốn đặt phòng')}
            className={cn(
              'lg:hidden text-xs font-bold px-3 py-1.5 rounded-full transition-all border shrink-0 ml-auto',
              scrolled
                ? 'bg-primary-600 text-white border-primary-600'
                : 'bg-white/15 text-white border-white/40',
            )}
          >
            Đặt ngay
          </button>
        </div>
      </header>

      {/* ── Drawer overlay ── */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* ── Drawer panel ── */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full w-72 z-[70] bg-white shadow-2xl transition-transform duration-300 flex flex-col',
          drawerOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Drawer header */}
        <div className="flex items-center justify-between px-6 h-16 border-b border-gray-100 shrink-0">
          <Link
            href="/"
            onClick={() => setDrawerOpen(false)}
            className="flex items-center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/vp-logo-blue.svg"
              alt="TripNest"
              width={100}
              height={57}
              className="h-10 w-auto"
            />
          </Link>
          <button
            onClick={() => setDrawerOpen(false)}
            aria-label="Đóng menu"
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors text-gray-500"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Drawer nav items — dạng dọc */}
        <nav className="flex-1 overflow-y-auto py-3">
          {DRAWER_NAV.map((link, i) => (
            <Link
              key={link.href + i}
              href={link.href}
              onClick={() => setDrawerOpen(false)}
              className="flex items-center gap-4 px-6 py-4 text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition-colors border-b border-gray-50 last:border-0"
            >
              <span className="text-base font-medium tracking-wide">{link.label}</span>
            </Link>
          ))}
        </nav>

        {/* Drawer footer CTA */}
        <div className="px-6 py-5 border-t border-gray-100 shrink-0">
          <button
            onClick={() => { setDrawerOpen(false); openFloatingChat('Tôi muốn đặt phòng') }}
            className="block w-full text-center py-3 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-xl transition-colors text-sm"
          >
            Đặt phòng ngay
          </button>
          <p className="text-center text-xs text-gray-400 mt-2">AI tư vấn · Miễn phí</p>
        </div>
      </aside>

      {/* ── Floating chat widget ── */}
      <FloatingChatWidget />
    </>
  )
}

// ─── Floating Chat Widget ─────────────────────────────────────────────────────
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function renderMd(text: string) {
  // Escape raw text first to prevent XSS, then apply safe markdown transforms
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(
      /\[([^\]]+)\]\(([^)]+)\)/g,
      (_match, label: string, href: string) => {
        // Allow only internal paths and http/https external links
        const safe = href.startsWith('/') || href.startsWith('https://') || href.startsWith('http://')
        const safeHref = safe ? href : '#'
        return `<a href="${safeHref}" class="inline-flex items-center gap-1 mt-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#0a1f3d] text-white hover:bg-[#c9a84c] transition-colors no-underline">${label} →</a>`
      },
    )
    .replace(/\n/g, '<br/>')
}

function cleanAiText(text: string) {
  return text
    .replace(/\[AGENT:[^\]]*\]/g, '')
    .replace(/```json[\s\S]*?```/g, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/__PAYMENT_SUCCESS__[^\n]*/g, '')
    .trim()
}

function FloatingChatWidget() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pulse, setPulse] = useState(true)
  const bottomRef = useRef<HTMLDivElement>(null)

  // Dùng chung session ID với trang /chat để backend nhớ ngữ cảnh
  const [sessionId] = useState<string>(() =>
    typeof window !== 'undefined' ? getOrCreateSessionId() : 'ssr'
  )

  const { messages, input, handleInputChange, handleSubmit, isLoading, append } = useChat({
    api: '/api/chat',
    streamProtocol: 'text',
    body: { session_id: sessionId },
    onError: () => {},
  })

  // Chỉ lưu messages khi người dùng chủ động bấm "Mở rộng ↗" — không lưu tự động
  // để tránh làm ô nhiễm /chat khi người dùng vào trực tiếp không qua widget.
  function expandToChat() {
    try {
      if (messages.length > 0)
        localStorage.setItem(WIDGET_MSGS_KEY, JSON.stringify(messages))
    } catch {}
    setOpen(false)
    router.push('/chat')
  }

  useEffect(() => { if (open) setPulse(false) }, [open])
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  useEffect(() => {
    function onOpen(e: Event) {
      const msg = (e as CustomEvent).detail?.msg as string | undefined
      setOpen(true)
      if (msg) append({ role: 'user', content: msg })
    }
    window.addEventListener('tripnest:openchat', onOpen)
    return () => window.removeEventListener('tripnest:openchat', onOpen)
  }, [append])

  // Show typing dots when loading but no visible streamed text yet
  const lastMsg = messages.at(-1)
  const lastClean = lastMsg?.role === 'assistant' ? cleanAiText(lastMsg.content) : ''
  const showTyping = isLoading && !lastClean
  // Quick replies theo ngữ cảnh câu hỏi bot vừa đặt (số đêm, ngân sách, điểm đến...)
  // useMemo: tránh quét regex toàn bộ hội thoại mỗi keystroke trong ô input
  const quickReplies = useMemo(
    () => (!isLoading && lastMsg?.role === 'assistant' ? getQuickReplies(messages) : []),
    [messages, isLoading], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const agentLabel = isLoading
    ? lastMsg?.content.match(/\[AGENT:\s*([^\]]+)\]/)?.[1]?.trim() ?? null
    : null

  return (
    <>
      {/* ── Panel ── */}
      {open && (
        <div
          className="fixed bottom-20 right-4 sm:right-6 z-[80] w-[340px] sm:w-[360px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden"
          style={{ maxHeight: 'min(520px, calc(100dvh - 100px))' }}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 bg-[#0a1f3d] shrink-0">
            <div className="relative">
              <div className="w-9 h-9 rounded-full bg-[#c9a84c] flex items-center justify-center text-white font-bold text-sm">AI</div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 border-2 border-[#0a1f3d] rounded-full" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-semibold leading-none">TripNest AI</p>
              <p className="text-white/60 text-xs mt-0.5">Trực tuyến · Phản hồi ngay</p>
            </div>
            {/* Expand to full chat page */}
            <button
              onClick={expandToChat}
              className="text-white/60 hover:text-white transition-colors p-1"
              aria-label="Mở trang chat đầy đủ"
              title="Mở trang chat đầy đủ"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
              </svg>
            </button>
            <button onClick={() => setOpen(false)} className="text-white/60 hover:text-white transition-colors p-1" aria-label="Đóng">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
            {/* Static welcome bubble */}
            <div className="flex justify-start">
              <div
                className="bg-white border border-gray-100 rounded-2xl rounded-tl-sm px-3.5 py-2.5 max-w-[85%] text-sm text-gray-800 shadow-sm leading-relaxed"
                dangerouslySetInnerHTML={{ __html: renderMd(WELCOME) }}
              />
            </div>

            {/* Quick-prompt chips — only before first user message */}
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-1.5 pl-1">
                {QUICK_CHIPS.map(chip => (
                  <button
                    key={chip}
                    onClick={() => append({ role: 'user', content: chip })}
                    className="text-xs bg-white border border-gray-200 text-gray-700 rounded-full px-3 py-1.5 hover:border-[#0a1f3d] hover:text-[#0a1f3d] transition-colors"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            {/* Streamed messages */}
            {messages.map(m => {
              const content = m.role === 'assistant' ? cleanAiText(m.content) : m.content
              if (!content) return null
              return (
                <div key={m.id} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                  {m.role === 'assistant' ? (
                    <div
                      className="bg-white border border-gray-100 rounded-2xl rounded-tl-sm px-3.5 py-2.5 max-w-[85%] text-sm text-gray-800 shadow-sm leading-relaxed break-words"
                      dangerouslySetInnerHTML={{ __html: renderMd(content) }}
                    />
                  ) : (
                    <div className="bg-[#0a1f3d] text-white rounded-2xl rounded-tr-sm px-3.5 py-2.5 max-w-[85%] text-sm leading-relaxed break-words">
                      {content}
                    </div>
                  )}
                </div>
              )
            })}

            {/* Typing / agent-label indicator */}
            {(showTyping || agentLabel) && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
                  {agentLabel ? (
                    <p className="text-xs text-gray-500 italic">{agentLabel}</p>
                  ) : (
                    <span className="flex gap-1">
                      {[0, 1, 2].map(i => (
                        <span key={i} className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
                          style={{ animationDelay: `${i * 150}ms` }} />
                      ))}
                    </span>
                  )}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick reply chips — trả lời nhanh câu bot đang hỏi, ngay trên ô nhập */}
          {quickReplies.length > 0 && (
            <div className="flex-none px-3 pt-2 pb-1 bg-white border-t border-gray-100 flex flex-wrap gap-1.5">
              {quickReplies.map(chip => (
                <button
                  key={chip}
                  onClick={() => append({ role: 'user', content: chip })}
                  className="text-xs bg-[#f5f4f0] border border-gray-200 text-gray-700 rounded-full px-3 py-1.5 hover:border-[#0a1f3d] hover:text-[#0a1f3d] transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {/* Full-page CTA — hiện khi có ít nhất 2 tin nhắn */}
          {messages.length >= 2 && (
            <div className="flex-none px-3 py-2 bg-[#f5f4f0] border-t border-gray-100 flex items-center justify-between gap-2">
              <p className="text-xs text-gray-400 leading-tight">
                Muốn xem kết quả phòng, lịch trình đầy đủ?
              </p>
              <button
                onClick={expandToChat}
                className="shrink-0 text-xs font-bold px-3 py-1.5 rounded-full bg-[#0a1f3d] text-white hover:bg-[#c9a84c] transition-colors whitespace-nowrap"
              >
                Mở rộng ↗
              </button>
            </div>
          )}

          {/* Input */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2 px-3 py-3 border-t border-gray-100 bg-white shrink-0">
            <input
              type="text"
              value={input}
              onChange={handleInputChange}
              placeholder="Hỏi về phòng, giá, lịch trình..."
              disabled={isLoading}
              className="flex-1 text-sm px-3 py-2 bg-gray-100 rounded-full focus:outline-none focus:ring-2 focus:ring-[#0a1f3d]/20 focus:bg-white transition-all disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="w-9 h-9 bg-[#0a1f3d] disabled:bg-gray-200 text-white rounded-full flex items-center justify-center transition-colors shrink-0"
            >
              <svg className="w-4 h-4 rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 19V5m0 0l-7 7m7-7l7 7" />
              </svg>
            </button>
          </form>
        </div>
      )}

      {/* ── Toggle button ── */}
      <button
        onClick={() => setOpen(v => !v)}
        aria-label="Mở chat hỗ trợ"
        className={cn(
          'fixed bottom-4 right-4 sm:right-6 z-[80] w-14 h-14 rounded-full shadow-xl flex items-center justify-center transition-all duration-300',
          open ? 'bg-gray-700' : 'bg-[#0a1f3d] hover:scale-110',
        )}
      >
        {open ? (
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <>
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            {pulse && (
              <span className="absolute top-0 right-0 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#c9a84c] opacity-75" />
                <span className="relative inline-flex rounded-full h-4 w-4 bg-[#c9a84c]" />
              </span>
            )}
          </>
        )}
      </button>
    </>
  )
}
