'use client'
import { useState } from 'react'
import type { ItinerarySource } from '@/lib/types'

interface ItineraryPanelProps {
  city: string
  days: number
  adults: number
  children: number
  sources: ItinerarySource[]
  itineraryText?: string
}

export function ItineraryPanel({ city, days, adults, children, sources, itineraryText }: ItineraryPanelProps) {
  const guestLabel = buildGuestLabel(adults, children)
  const [copyState, setCopyState] = useState<'idle' | 'copied'>('idle')

  function buildShareText(): string {
    const header = `🗺️ Lịch trình ${city} ${days} ngày — ${guestLabel}\n${'─'.repeat(40)}\n\n`
    const body = itineraryText ?? `Lịch trình ${city} ${days} ngày cho ${guestLabel}`
    const footer = `\n\n${'─'.repeat(40)}\n✈️ Đặt phòng tại TripNest AI`
    return `${header}${body}${footer}`
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(buildShareText())
      setCopyState('copied')
      setTimeout(() => setCopyState('idle'), 2000)
    } catch { /* clipboard denied */ }
  }

  async function handleShare() {
    const text = buildShareText()
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: `Lịch trình ${city} ${days} ngày`, text })
        return
      } catch { /* user cancelled */ }
    }
    // Fallback: copy
    handleCopy()
  }

  function handleExportPdf() {
    if (!itineraryText) return
    try {
      localStorage.setItem('tripnest_print_data', JSON.stringify({
        city,
        days,
        adults,
        children,
        itineraryText,
        generatedAt: new Date().toISOString(),
      }))
      window.open('/itinerary/print', '_blank')
    } catch { /* storage unavailable */ }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-2xl bg-teal-50 flex items-center justify-center flex-shrink-0">
          <span className="text-2xl">🗺️</span>
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-800">Lịch trình {city}</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {days} ngày · {guestLabel}
          </p>
        </div>
      </div>

      {/* Trip context chips */}
      <div className="flex flex-wrap gap-2">
        <Chip icon="📍" label={city} />
        <Chip icon="🌙" label={`${days} ngày`} />
        {adults > 0 && <Chip icon="👤" label={`${adults} người lớn`} />}
        {children > 0 && <Chip icon="👶" label={`${children} trẻ em`} />}
        {children > 0 && <Chip icon="✅" label="Thân thiện trẻ em" accent />}
      </div>

      {/* Share / Copy / PDF buttons */}
      <div className="flex gap-2">
        <button
          onClick={handleCopy}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 hover:border-teal-300 hover:text-teal-700 hover:bg-teal-50 transition-colors"
        >
          <span>{copyState === 'copied' ? '✓' : '📋'}</span>
          <span>{copyState === 'copied' ? 'Đã sao chép!' : 'Sao chép'}</span>
        </button>
        <button
          onClick={handleShare}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 hover:border-teal-300 hover:text-teal-700 hover:bg-teal-50 transition-colors"
        >
          <span>📤</span>
          <span>Chia sẻ</span>
        </button>
        {itineraryText && (
          <button
            onClick={handleExportPdf}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-teal-200 text-sm text-teal-700 bg-teal-50 hover:bg-teal-100 transition-colors font-medium"
          >
            <span>📄</span>
            <span>Xuất PDF</span>
          </button>
        )}
      </div>

      {/* Web sources */}
      {sources.length > 0 && (
        <div>
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
            Nguồn tham khảo từ web
          </p>
          <div className="space-y-3">
            {sources.map((src, i) => (
              <SourceCard key={i} source={src} />
            ))}
          </div>
        </div>
      )}

      <p className="text-xs text-gray-400 italic">
        Lịch trình chi tiết đang được tổng hợp trong chat bên trái →
      </p>
    </div>
  )
}

function buildGuestLabel(adults: number, children: number): string {
  if (adults === 2 && children === 0) return 'Cặp đôi'
  if (children > 0) return `Gia đình ${adults + children} người`
  if (adults > 2) return `Nhóm ${adults} người`
  return `${adults} người`
}

function Chip({ icon, label, accent }: { icon: string; label: string; accent?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
        accent
          ? 'bg-green-50 text-green-700 border border-green-200'
          : 'bg-gray-100 text-gray-600'
      }`}
    >
      <span>{icon}</span>
      {label}
    </span>
  )
}

function SourceCard({ source }: { source: ItinerarySource }) {
  const safeUrl = /^https?:\/\//i.test(source.url) ? source.url : '#'
  return (
    <a
      href={safeUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="block p-3 rounded-xl border border-gray-200 bg-white hover:border-teal-300 hover:bg-teal-50 transition-colors group"
    >
      <p className="text-sm font-medium text-gray-700 group-hover:text-teal-700 line-clamp-1">
        {source.title || source.url}
      </p>
      {source.snippet && (
        <p className="text-xs text-gray-400 mt-1 line-clamp-2">{source.snippet}</p>
      )}
      <p className="text-xs text-teal-500 mt-1.5 truncate">{source.url}</p>
    </a>
  )
}
