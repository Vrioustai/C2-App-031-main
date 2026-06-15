'use client'

import type { ContentView, Room } from '@/lib/types'
import type { SavedFormData } from '@/components/Booking/BookingForm'
import { MatchScoreList } from '@/components/RoomCard/MatchScoreList'
import { CompareTable } from '@/components/RoomCard/CompareTable'
import { BookingForm } from '@/components/Booking/BookingForm'
import { VietQRDisplay } from '@/components/Booking/VietQRDisplay'
import { ItineraryPanel } from '@/components/Itinerary/ItineraryPanel'
import { PackagePanel } from '@/components/Package/PackagePanel'
import { ComboPanel } from '@/components/Combo/ComboPanel'

interface ContentPanelProps {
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

export function ContentPanel({
  view,
  sessionId,
  isLoading,
  onViewChange,
  onBack,
  onNewSearch,
  onQuickPrompt,
  onPaymentSuccess,
  savedFormData,
  onFormChange,
}: ContentPanelProps) {
  if (!view) return <div className="h-full"><EmptyState onQuickPrompt={onQuickPrompt} /></div>

  function handleRoomSelect(room: Room) {
    onViewChange({ type: 'booking_form', room })
  }

  return (
    <div className="p-6 relative">
      {isLoading && view.type !== 'vietqr' && (
        <div className="flex items-center gap-2 text-xs text-primary-600 bg-primary-50 border border-primary-100 rounded-lg px-3 py-2 mb-4">
          <span className="inline-flex gap-0.5">
            <span className="w-1 h-1 rounded-full bg-primary-500 animate-bounce [animation-delay:0ms]" />
            <span className="w-1 h-1 rounded-full bg-primary-500 animate-bounce [animation-delay:150ms]" />
            <span className="w-1 h-1 rounded-full bg-primary-500 animate-bounce [animation-delay:300ms]" />
          </span>
          Đang cập nhật gợi ý...
        </div>
      )}

      {view.type === 'match_scores' && (
        <MatchScoreList rooms={view.rooms} onSelect={handleRoomSelect} />
      )}
      {view.type === 'comparison' && (
        <CompareTable rooms={view.rooms} onSelect={handleRoomSelect} />
      )}
      {view.type === 'booking_form' && (
        <BookingForm
          room={view.room}
          sessionId={sessionId}
          onViewChange={onViewChange}
          onBack={onBack}
          initialData={savedFormData}
          onFormChange={onFormChange}
        />
      )}
      {view.type === 'vietqr' && (
        <VietQRDisplay
          qrDataUrl={view.qrDataUrl}
          amount={view.amount}
          bookingId={view.bookingId}
          confirmationCode={view.confirmationCode}
          city={view.city}
          nights={view.nights}
          adults={view.adults}
          children={view.children}
          sessionId={sessionId}
          onNewSearch={onNewSearch}
          onPaymentSuccess={onPaymentSuccess}
        />
      )}
      {view.type === 'itinerary' && (
        <ItineraryPanel
          city={view.city}
          days={view.days}
          adults={view.adults}
          children={view.children}
          sources={view.sources}
          itineraryText={view.itineraryText}
        />
      )}
      {view.type === 'packages' && (
        <PackagePanel
          packages={view.packages}
          adults={view.adults}
          children={view.children}
        />
      )}
      {view.type === 'combo' && (
        <ComboPanel
          combo={view.combo}
          room={view.room}
          onBookCombo={(room, specialReq) => {
            onFormChange?.({ special_req: specialReq } as SavedFormData)
            onViewChange({ type: 'booking_form', room })
          }}
          onBookRoomOnly={(room) => onViewChange({ type: 'booking_form', room })}
        />
      )}
    </div>
  )
}

const EMPTY_PROMPTS = [
  { label: 'Gia đình 4 người, 3 đêm',           desc: 'Gợi ý phòng gia đình phù hợp' },
  { label: 'Honeymoon có hồ bơi riêng',          desc: 'Villa hoặc suite lãng mạn' },
  { label: 'Lịch trình Đà Nẵng 3 ngày 2 người', desc: 'AI tìm web và lên lịch trình chi tiết' },
  { label: 'Đà Lạt có gì đẹp cho gia đình?',    desc: 'Gợi ý điểm tham quan thân thiện trẻ em' },
]

function EmptyState({ onQuickPrompt }: { onQuickPrompt?: (text: string) => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8">
      <div className="w-16 h-16 rounded-full bg-sand-100 flex items-center justify-center mx-auto mb-4">
        <span className="text-2xl">🏖️</span>
      </div>
      <p className="text-gray-700 font-semibold mb-1">Tư vấn của bạn sẽ hiện ở đây</p>
      <p className="text-sm text-gray-400 mb-6">Chat với TripNest AI để nhận gợi ý phòng phù hợp nhất</p>

      {onQuickPrompt && (
        <div className="w-full max-w-sm space-y-2">
          <p className="text-xs text-gray-400 uppercase tracking-wide font-medium mb-3">Thử ngay</p>
          {EMPTY_PROMPTS.map((p) => (
            <button
              key={p.label}
              onClick={() => onQuickPrompt(p.label)}
              className="w-full text-left px-4 py-3 rounded-xl border border-gray-200 bg-white hover:border-primary-300 hover:bg-primary-50 transition-colors group"
            >
              <p className="text-sm font-medium text-gray-700 group-hover:text-primary-700">{p.label}</p>
              <p className="text-xs text-gray-400 mt-0.5">{p.desc}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
