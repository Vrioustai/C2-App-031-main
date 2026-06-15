'use client'

import { useEffect, useState, useMemo, useRef } from 'react'
import { Navbar } from '@/components/Home/Navbar'
import { Footer } from '@/components/Home/Footer'
import { fetchRooms } from '@/lib/api'
import { formatVND } from '@/lib/utils'
import type { Room } from '@/lib/types'

// ─── City tabs ────────────────────────────────────────────────────────────────
const CITY_TABS = [
  { value: '',          label: 'Tất cả',    emoji: '🗺️' },
  { value: 'Phú Quốc', label: 'Phú Quốc',  emoji: '🏝️' },
  { value: 'Nha Trang', label: 'Nha Trang', emoji: '🌊' },
  { value: 'Đà Nẵng',  label: 'Đà Nẵng',   emoji: '⛵' },
  { value: 'Hội An',   label: 'Hội An',     emoji: '🏮' },
  { value: 'Hạ Long',  label: 'Hạ Long',   emoji: '⛰️' },
  { value: 'Đà Lạt',   label: 'Đà Lạt',    emoji: '🌸' },
  { value: 'Phan Thiết', label: 'Phan Thiết', emoji: '🏄' },
]

const ROOM_TYPES = [
  { value: '',          label: 'Tất cả loại' },
  { value: 'standard', label: 'Standard' },
  { value: 'superior', label: 'Superior' },
  { value: 'deluxe',   label: 'Deluxe' },
  { value: 'suite',    label: 'Suite' },
  { value: 'villa',    label: 'Villa' },
]

// ─── Star display ─────────────────────────────────────────────────────────────
function Stars({ count = 5 }: { count?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <svg
          key={i}
          className={`w-3.5 h-3.5 ${i <= count ? 'text-amber-400' : 'text-gray-200'}`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  )
}

// ─── Trust badge ──────────────────────────────────────────────────────────────
function TrustBadge({ icon, title, sub }: { icon: string; title: string; sub: string }) {
  return (
    <div className="flex items-center gap-3 py-4 px-5">
      <span className="text-2xl shrink-0">{icon}</span>
      <div>
        <p className="text-sm font-bold text-gray-800">{title}</p>
        <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
      </div>
    </div>
  )
}

// ─── Hotel card (Vinpearl-style vertical) ─────────────────────────────────────
function HotelCard({ room }: { room: Room }) {
  const [imgErr, setImgErr] = useState(false)
  const imageUrl = room.images?.[0]

  const typeLabel: Record<string, string> = {
    standard: 'Standard', superior: 'Superior', deluxe: 'Deluxe',
    suite: 'Suite', villa: 'Villa', family: 'Family',
  }

  const starCount = room.tags.includes('luxury') ? 5 : room.tags.includes('budget-friendly') ? 3 : 4

  return (
    <article className="group bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 border border-gray-100 flex flex-col">
      {/* Image */}
      <div className="relative h-52 shrink-0 overflow-hidden">
        {imageUrl && !imgErr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={room.name}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={() => setImgErr(true)}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0a1f3d] to-[#1a3f7d] flex items-center justify-center text-5xl">
            🏖️
          </div>
        )}
        {/* Type badge */}
        <div className="absolute top-3 left-3 bg-[#0a1f3d]/85 backdrop-blur-sm text-white text-xs font-semibold px-3 py-1 rounded-full">
          {typeLabel[room.type] ?? room.type.toUpperCase()}
        </div>
        {room.tags.includes('luxury') && (
          <div className="absolute top-3 right-3 bg-[#c9a84c] text-white text-xs font-bold px-2.5 py-1 rounded-full">
            ★ Luxury
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-col flex-1 p-5">
        {/* Stars */}
        <Stars count={starCount} />

        {/* Name */}
        <h3 className="mt-2 text-base font-bold text-gray-900 group-hover:text-[#0a1f3d] transition-colors line-clamp-2 leading-snug min-h-[3rem]">
          {room.name}
        </h3>

        {/* Location */}
        <p className="text-xs text-gray-500 flex items-center gap-1 mt-2">
          <span>📍</span>
          <span className="truncate">{room.location?.city ?? 'Đà Nẵng'} · Tối đa {room.capacity.max} khách</span>
        </p>

        {/* Included highlight */}
        {room.included.length > 0 && (
          <p className="text-xs text-emerald-600 font-medium mt-2 truncate">
            🎁 {room.included.slice(0, 2).join(' · ')}
          </p>
        )}

        {/* Price + CTA */}
        <div className="mt-auto pt-4 border-t border-gray-100 flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wider">Giá chỉ từ</p>
            <p className="text-lg font-bold text-[#0a1f3d] leading-tight">
              {formatVND(room.price_per_night)}
            </p>
            <p className="text-[10px] text-gray-400">/đêm</p>
          </div>
          <button
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent('tripnest:openchat', {
                  detail: { msg: `Tôi muốn đặt ${room.name}` },
                })
              )
            }
            className="shrink-0 px-5 py-2.5 bg-[#c9a84c] hover:bg-[#b8943d] active:scale-95 text-white text-sm font-bold rounded-xl transition-all"
          >
            Đặt ngay
          </button>
        </div>
      </div>
    </article>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function HotelsPage() {
  const [rooms, setRooms]     = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState<string | null>(null)
  const [city, setCity]       = useState('')
  const [type, setType]       = useState('')
  const resultsRef = useRef<HTMLElement>(null)

  useEffect(() => {
    fetchRooms()
      .then(setRooms)
      .catch(() => setError('Không thể tải danh sách khách sạn. Vui lòng thử lại sau.'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    return rooms.filter(r => {
      if (city && r.location?.city !== city) return false
      if (type && r.type !== type) return false
      return true
    })
  }, [rooms, city, type])

  const minPrice = useMemo(
    () => (rooms.length ? Math.min(...rooms.map(r => r.price_per_night)) : 0),
    [rooms]
  )

  return (
    <div className="min-h-screen bg-[#f5f4f0]">
      <Navbar />

      {/* ── Hero ────────────────────────────────────────────────────────────── */}
      <div className="relative h-[420px] sm:h-[500px] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/banner-khach-san_1673594319.jpg.webp"
          alt="TripNest Hotels & Resorts"
          className="absolute inset-0 w-full h-full object-cover"
          onError={e => {
            (e.target as HTMLImageElement).src =
              'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=1600&q=80'
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a1f3d]/50 via-[#0a1f3d]/30 to-[#0a1f3d]/80" />

        <div className="relative z-10 h-full flex flex-col items-center justify-center text-center text-white px-4 pb-20">
          <p
            className="text-[11px] tracking-[0.35em] uppercase text-white/60 mb-3"
            style={{ fontFamily: 'sans-serif' }}
          >
            Khách sạn &amp; Resorts
          </p>
          <h1
            className="text-4xl sm:text-5xl font-bold mb-3 leading-tight"
            style={{ fontFamily: 'EB Garamond, Georgia, serif' }}
          >
            TripNest Hotels &amp; Resorts
          </h1>
          <p className="text-white/70 text-sm max-w-sm font-light">
            {rooms.length > 0
              ? `${rooms.length} cơ sở lưu trú · Từ ${formatVND(minPrice)}/đêm`
              : 'Hệ thống cơ sở lưu trú nghỉ dưỡng hàng đầu Việt Nam'}
          </p>
        </div>

        {/* Search bar overlapping bottom of hero */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 z-20 w-full max-w-3xl px-4">
          <div className="bg-white rounded-t-2xl shadow-2xl px-6 py-4 flex flex-wrap gap-4 items-end">
            {/* Destination */}
            <div className="flex-1 min-w-[150px]">
              <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                Điểm đến
              </label>
              <select
                value={city}
                onChange={e => setCity(e.target.value)}
                className="w-full text-sm font-bold text-gray-800 bg-transparent border-0 focus:outline-none cursor-pointer"
              >
                {CITY_TABS.map(c => (
                  <option key={c.value} value={c.value}>
                    {c.value || 'Tất cả điểm đến'}
                  </option>
                ))}
              </select>
            </div>
            <div className="hidden sm:block h-8 w-px bg-gray-200" />
            {/* Room type */}
            <div className="flex-1 min-w-[140px]">
              <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                Loại phòng
              </label>
              <select
                value={type}
                onChange={e => setType(e.target.value)}
                className="w-full text-sm font-bold text-gray-800 bg-transparent border-0 focus:outline-none cursor-pointer"
              >
                {ROOM_TYPES.map(t => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="hidden sm:block h-8 w-px bg-gray-200" />
            <button
              onClick={() => resultsRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="px-6 py-2.5 bg-[#0a1f3d] hover:bg-[#0d2a52] text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap"
            >
              Tìm kiếm
            </button>
          </div>
        </div>
      </div>

      {/* ── Trust badges ─────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 grid grid-cols-2 sm:grid-cols-4 divide-x divide-gray-100">
          <TrustBadge icon="🏷️" title="Giá tốt nhất" sub="Cam kết giá ưu đãi nhất thị trường" />
          <TrustBadge icon="⬆️" title="Nâng hạng phòng miễn phí" sub="Khi phòng cao hơn còn trống" />
          <TrustBadge icon="🔄" title="Hoàn hủy linh hoạt" sub="Hủy miễn phí trước 24 giờ" />
          <TrustBadge icon="🕐" title="Check-in/out linh hoạt" sub="Theo yêu cầu của khách" />
        </div>
      </div>

      {/* ── Destination tabs ─────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide py-3">
            {CITY_TABS.map(c => (
              <button
                key={c.value}
                onClick={() => setCity(c.value)}
                className={`flex items-center gap-1.5 whitespace-nowrap px-4 py-2 rounded-full text-sm font-semibold transition-all shrink-0 ${
                  city === c.value
                    ? 'bg-[#0a1f3d] text-white shadow-sm'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <span className="text-sm">{c.emoji}</span>
                {c.label}
              </button>
            ))}
            <div className="h-5 w-px bg-gray-200 mx-2 shrink-0" />
            {/* Type pills */}
            {ROOM_TYPES.slice(1).map(t => (
              <button
                key={t.value}
                onClick={() => setType(type === t.value ? '' : t.value)}
                className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all shrink-0 ${
                  type === t.value
                    ? 'bg-[#c9a84c] text-white border-[#c9a84c]'
                    : 'border-gray-200 text-gray-500 hover:border-[#c9a84c] hover:text-[#c9a84c]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Main content ─────────────────────────────────────────────────────── */}
      <main ref={resultsRef} className="max-w-7xl mx-auto px-4 sm:px-6 py-10 scroll-mt-16">

        {/* Error banner */}
        {error && (
          <div className="mb-8 flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl px-5 py-4 text-sm">
            <span className="text-xl shrink-0">⚠️</span>
            <span>{error}</span>
            <button
              onClick={() => { setError(null); setLoading(true); fetchRooms().then(setRooms).catch(() => setError('Không thể tải danh sách khách sạn. Vui lòng thử lại sau.')).finally(() => setLoading(false)) }}
              className="ml-auto shrink-0 text-xs font-semibold underline"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* Section header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
          <div>
            <p className="text-[11px] tracking-[0.25em] uppercase text-[#c9a84c] font-bold mb-1">
              Khám phá
            </p>
            <h2
              className="text-2xl sm:text-3xl font-bold text-[#0a1f3d]"
              style={{ fontFamily: 'EB Garamond, Georgia, serif' }}
            >
              {city
                ? `Khách sạn tại ${city}`
                : 'Tất cả Khách sạn & Resorts'}
            </h2>
          </div>
          <div className="flex items-center gap-4">
            {!loading && (
              <p className="text-sm text-gray-400">
                {filtered.length} cơ sở
              </p>
            )}
            <button
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent('tripnest:openchat', {
                    detail: { msg: 'Tư vấn giúp tôi chọn khách sạn phù hợp nhu cầu' },
                  })
                )
              }
              className="flex items-center gap-1.5 text-sm text-[#c9a84c] font-bold hover:underline underline-offset-2"
            >
              <span>✨</span>
              Để AI tư vấn
            </button>
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2, 3, 4, 5].map(i => (
              <div key={i} className="bg-white rounded-2xl h-80 animate-pulse shadow-sm" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24">
            <p className="text-5xl mb-4">🔍</p>
            <p className="text-xl font-bold text-gray-700 mb-2">
              Không tìm thấy khách sạn phù hợp
            </p>
            <p className="text-gray-400 text-sm mb-8">
              Thử chọn điểm đến khác hoặc để AI tư vấn cho bạn
            </p>
            <button
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent('tripnest:openchat', {
                    detail: { msg: 'Tư vấn giúp tôi tìm khách sạn phù hợp' },
                  })
                )
              }
              className="inline-block px-8 py-3 bg-[#c9a84c] text-white font-bold rounded-xl hover:bg-[#b8943d] transition-colors"
            >
              Chat với AI
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map(room => (
              <HotelCard key={room.id} room={room} />
            ))}
          </div>
        )}

        {/* Bottom AI CTA banner */}
        {!loading && filtered.length > 0 && (
          <div className="mt-14 relative overflow-hidden rounded-2xl bg-[#0a1f3d] px-8 py-10 text-white text-center">
            <div
              className="absolute inset-0 opacity-20 pointer-events-none"
              style={{
                backgroundImage:
                  'radial-gradient(ellipse at 15% 50%, #c9a84c 0%, transparent 55%), radial-gradient(ellipse at 85% 50%, #1a5f7a 0%, transparent 55%)',
              }}
            />
            <div className="relative z-10">
              <p className="text-[11px] tracking-[0.3em] uppercase text-[#c9a84c] font-bold mb-2">
                Tư vấn cá nhân hoá
              </p>
              <h3
                className="text-2xl font-bold mb-2"
                style={{ fontFamily: 'EB Garamond, Georgia, serif' }}
              >
                Chưa tìm được khách sạn ưng ý?
              </h3>
              <p className="text-white/60 text-sm mb-6 max-w-md mx-auto">
                TripNest AI sẽ hỏi về nhu cầu, ngân sách và phong cách nghỉ dưỡng để gợi ý
                cơ sở lưu trú phù hợp nhất cho bạn
              </p>
              <button
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent('tripnest:openchat', {
                      detail: {
                        msg: 'Tư vấn giúp tôi chọn khách sạn theo ngân sách và nhu cầu',
                      },
                    })
                  )
                }
                className="inline-block px-8 py-3 bg-[#c9a84c] hover:bg-[#b8943d] active:scale-95 text-white font-bold rounded-xl transition-all"
              >
                Chat với AI ngay
              </button>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}
