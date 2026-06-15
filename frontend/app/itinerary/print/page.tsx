'use client'

import { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'

interface PrintData {
  city: string
  days: number
  adults: number
  children: number
  itineraryText: string
  generatedAt: string
}

export default function ItineraryPrintPage() {
  const [data, setData] = useState<PrintData | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem('tripnest_print_data')
      if (raw) {
        setData(JSON.parse(raw) as PrintData)
      }
    } catch {}
    setReady(true)
  }, [])

  // Auto-print after data loads
  useEffect(() => {
    if (!ready || !data) return
    const t = setTimeout(() => window.print(), 700)
    return () => clearTimeout(t)
  }, [ready, data])

  if (!ready) return null

  if (!data) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-500 text-sm">
        Không tìm thấy dữ liệu lịch trình. Vui lòng quay lại trang chat và thử lại.
      </div>
    )
  }

  const guestLabel = (() => {
    if (data.adults === 2 && data.children === 0) return 'Cặp đôi'
    if (data.children > 0) return `Gia đình ${data.adults + data.children} người`
    if (data.adults > 2) return `Nhóm ${data.adults} người`
    return `${data.adults} người`
  })()

  const printDate = new Date(data.generatedAt).toLocaleDateString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })

  return (
    <>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { margin: 0; }
          @page { margin: 20mm 15mm; size: A4; }
        }
        body { font-family: 'Georgia', serif; background: white; color: #1a1a2e; }
        .markdown-body h1, .markdown-body h2, .markdown-body h3 {
          color: #0a1f3d; margin-top: 1.2em; margin-bottom: 0.4em; font-weight: 700;
        }
        .markdown-body h2 { font-size: 1.15em; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; }
        .markdown-body h3 { font-size: 1em; color: #c9a84c; }
        .markdown-body p { margin: 0.5em 0; line-height: 1.7; font-size: 0.92em; }
        .markdown-body strong { color: #0a1f3d; }
        .markdown-body ul, .markdown-body ol { padding-left: 1.4em; margin: 0.4em 0; }
        .markdown-body li { margin: 0.2em 0; font-size: 0.9em; line-height: 1.6; }
        .markdown-body hr { border: none; border-top: 1px dashed #d1d5db; margin: 1em 0; }
      `}</style>

      {/* Print button — hidden on actual print */}
      <div className="no-print fixed top-4 right-4 flex gap-2 z-50">
        <button
          onClick={() => window.print()}
          className="px-5 py-2.5 bg-[#0a1f3d] text-white text-sm font-bold rounded-xl shadow-lg hover:bg-[#0d2a52] transition-colors"
        >
          🖨️ In / Lưu PDF
        </button>
        <button
          onClick={() => window.close()}
          className="px-4 py-2.5 border border-gray-300 text-gray-600 text-sm rounded-xl hover:bg-gray-50 transition-colors"
        >
          Đóng
        </button>
      </div>

      <div className="max-w-[780px] mx-auto px-8 py-10">
        {/* Cover header */}
        <div className="border-b-2 border-[#0a1f3d] pb-6 mb-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] tracking-[0.3em] uppercase text-[#c9a84c] font-bold mb-2">
                TripNest AI · Lịch trình du lịch
              </p>
              <h1 className="text-3xl font-bold text-[#0a1f3d] leading-tight">
                {data.city}
              </h1>
              <p className="text-base text-gray-500 mt-1.5">
                {data.days} ngày · {guestLabel}
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="w-14 h-14 rounded-2xl bg-[#0a1f3d] flex items-center justify-center">
                <span className="text-2xl">🗺️</span>
              </div>
              <p className="text-[10px] text-gray-400 mt-2">Tạo ngày {printDate}</p>
            </div>
          </div>

          {/* Info pills */}
          <div className="flex flex-wrap gap-2 mt-5">
            <InfoPill icon="📍" label={data.city} />
            <InfoPill icon="🌙" label={`${data.days} ngày`} />
            <InfoPill icon="👤" label={`${data.adults} người lớn`} />
            {data.children > 0 && <InfoPill icon="👶" label={`${data.children} trẻ em`} />}
            {data.children > 0 && <InfoPill icon="✅" label="Thân thiện trẻ em" accent />}
          </div>
        </div>

        {/* Itinerary body */}
        <div className="markdown-body">
          <ReactMarkdown>{data.itineraryText}</ReactMarkdown>
        </div>

        {/* Footer */}
        <div className="mt-10 pt-6 border-t border-gray-200 flex items-center justify-between text-xs text-gray-400">
          <div className="flex items-center gap-2">
            <span className="text-base">✈️</span>
            <span>Đặt phòng tại <strong className="text-[#0a1f3d]">TripNest AI</strong></span>
          </div>
          <p>Lịch trình được tạo bởi AI · Có thể thay đổi tùy thực tế</p>
        </div>
      </div>
    </>
  )
}

function InfoPill({ icon, label, accent }: { icon: string; label: string; accent?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
      accent
        ? 'bg-green-50 text-green-700 border-green-200'
        : 'bg-gray-50 text-gray-600 border-gray-200'
    }`}>
      <span>{icon}</span>
      {label}
    </span>
  )
}
