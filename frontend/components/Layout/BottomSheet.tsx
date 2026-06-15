'use client'

import { useState, useEffect } from 'react'
import { ChevronDown } from 'lucide-react'
import { ContentPanel } from './ContentPanel'
import type { ContentView } from '@/lib/types'
import type { SavedFormData } from '@/components/Booking/BookingForm'

interface BottomSheetProps {
  view: ContentView
  sessionId: string | null
  isLoading: boolean
  onViewChange: (view: ContentView) => void
  onBack?: () => void
  onNewSearch?: () => void
  onQuickPrompt?: (text: string) => void
  onPaymentSuccess?: (city: string, nights: number, adults: number, children: number) => void
  savedFormData?: Partial<SavedFormData>
  onFormChange?: (data: SavedFormData) => void
}

function sheetLabel(view: ContentView, isLoading: boolean): string {
  if (isLoading) return '⌛ Đang tìm phòng phù hợp...'
  if (!view) return ''
  if (view.type === 'match_scores')  return `🏆 ${view.rooms.length} phòng phù hợp với bạn`
  if (view.type === 'comparison')    return `📊 So sánh ${view.rooms.length} phòng`
  if (view.type === 'booking_form')  return `📋 Đặt phòng · ${view.room.name}`
  if (view.type === 'vietqr')        return '✅ Xác nhận & thanh toán'
  if (view.type === 'itinerary')     return `🗺️ Lịch trình ${view.city} ${view.days} ngày`
  if (view.type === 'packages')      return `🎁 ${view.packages.length} gói combo đề xuất cho bạn`
  return ''
}

export function BottomSheet({
  view, sessionId, isLoading,
  onViewChange, onBack, onNewSearch, onQuickPrompt, onPaymentSuccess,
  savedFormData, onFormChange,
}: BottomSheetProps) {
  const [expanded, setExpanded] = useState(false)

  // Tự mở khi AI trả về recommendations mới
  useEffect(() => {
    if (view?.type === 'match_scores' || view?.type === 'comparison') {
      setExpanded(true)
    }
  }, [view])

  // Mở khi đang loading (báo hiệu cho user)
  useEffect(() => {
    if (isLoading) setExpanded(false)
  }, [isLoading])

  const visible = view !== null || isLoading
  if (!visible) return null

  const label = sheetLabel(view, isLoading)

  return (
    <>
      {/* Backdrop */}
      {expanded && (
        <div
          className="fixed inset-0 bg-black/30 z-40 lg:hidden"
          onClick={() => setExpanded(false)}
        />
      )}

      {/* Sheet */}
      <div
        className={[
          'fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-2xl shadow-2xl lg:hidden',
          'transition-all duration-300 ease-out flex flex-col',
          expanded ? 'max-h-[90dvh]' : 'max-h-20',
        ].join(' ')}
      >
        {/* Handle bar */}
        <button
          className="flex-none flex items-center justify-between px-5 h-16 w-full text-left"
          onClick={() => setExpanded((e) => !e)}
          aria-label={expanded ? 'Thu gọn' : 'Mở rộng'}
        >
          {/* Grip */}
          <span className="absolute left-1/2 -translate-x-1/2 top-2.5 w-10 h-1 rounded-full bg-gray-300" />

          <span className="text-sm font-semibold text-gray-800 mt-2 truncate pr-4">{label}</span>

          <ChevronDown
            size={18}
            className={[
              'flex-none text-gray-400 mt-2 transition-transform duration-300',
              expanded ? 'rotate-0' : 'rotate-180',
            ].join(' ')}
          />
        </button>

        {/* Scrollable content — only rendered when expanded to avoid layout cost */}
        {expanded && (
          <div className="flex-1 overflow-y-auto">
            <ContentPanel
              view={view}
              sessionId={sessionId}
              isLoading={isLoading}
              onViewChange={(next) => {
                onViewChange(next)
                // Giữ sheet mở khi chuyển sang booking form
                if (next?.type === 'booking_form') setExpanded(true)
              }}
              onBack={onBack}
              onNewSearch={() => { setExpanded(false); onNewSearch?.() }}
              onQuickPrompt={onQuickPrompt}
              onPaymentSuccess={onPaymentSuccess}
              savedFormData={savedFormData}
              onFormChange={onFormChange}
            />
          </div>
        )}
      </div>
    </>
  )
}
