'use client'

import { useState } from 'react'
import Image from 'next/image'
import { cn, formatVND, amenityIcon, pastelBadgeClass } from '@/lib/utils'
import { getSocialProof } from '@/lib/social-proof'
import type { RoomWithScore, Room } from '@/lib/types'
import { PriceAlertModal } from '@/components/PriceAlert/PriceAlertModal'

interface MatchScoreCardProps {
  room: RoomWithScore
  dbRoom?: Room
  onSelect: (room: Room) => void
}

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 85 ? 'text-green-600 bg-green-50 ring-green-200'
    : score >= 70 ? 'text-yellow-600 bg-yellow-50 ring-yellow-200'
    : 'text-orange-600 bg-orange-50 ring-orange-200'
  return (
    <span className={cn('text-base font-bold px-2 py-0.5 rounded-lg ring-1 whitespace-nowrap', color)}>
      {score}% phù hợp
    </span>
  )
}

export function MatchScoreCard({ room, dbRoom, onSelect }: MatchScoreCardProps) {
  const sp = getSocialProof(room.id)
  const [imgError, setImgError]           = useState(false)
  const [showAlertModal, setShowAlertModal] = useState(false)

  const imageUrl = dbRoom?.images?.[0]
  const showImage = !!imageUrl && !imgError

  const fullRoom: Room = dbRoom ?? {
    id: room.id, name: room.name, type: '', price_per_night: room.price_per_night,
    capacity: { adults: 2, children: 0, max: 4 },
    amenities: room.amenities ?? [], included: room.included ?? [], description: '', tags: [],
  }

  const amenities   = dbRoom?.amenities ?? room.amenities ?? []
  const included    = dbRoom?.included  ?? room.included  ?? []
  const description = dbRoom?.description ?? ''
  const capacity    = dbRoom?.capacity
  const price       = dbRoom?.price_per_night ?? room.price_per_night

  return (
    <div className="border border-gray-200 rounded-2xl bg-white shadow-sm hover:shadow-md transition-shadow overflow-hidden">

      {/* ── Room image / gradient fallback ── */}
      <div className={cn(
        'relative h-44 overflow-hidden',
        !showImage && 'bg-gradient-to-br',
        !showImage && sp.gradient,
      )}>
        {showImage ? (
          <>
            <Image
              src={imageUrl}
              alt={room.name}
              fill
              sizes="(max-width: 768px) 100vw, 480px"
              className="object-cover"
              onError={() => setImgError(true)}
            />
            {/* Dark gradient overlay for badge readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20" />
          </>
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-5xl drop-shadow-md">
            {sp.icon}
          </span>
        )}

        {/* Match score badge — top right */}
        <div className="absolute top-3 right-3">
          <ScoreBadge score={room.match_score} />
        </div>

        {/* Popular badge — top left */}
        {sp.badge && (
          <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm text-xs font-semibold text-gray-700 px-2.5 py-1 rounded-full shadow-sm">
            🏅 {sp.badge}
          </div>
        )}

        {/* Urgency: rooms left — bottom left */}
        {sp.rooms_left <= 2 && (
          <div className="absolute bottom-3 left-3 bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full animate-pulse">
            🔥 Còn {sp.rooms_left} phòng!
          </div>
        )}

        {/* Viewers — bottom right */}
        <div className="absolute bottom-3 right-3 bg-black/40 backdrop-blur-sm text-white text-xs px-2 py-1 rounded-full">
          👀 {sp.viewers} người đang xem
        </div>
      </div>

      {/* ── Body ── */}
      <div className="p-4">

        {/* Title + rating */}
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="font-bold text-gray-900 text-sm leading-tight">{room.name}</h3>
          <div className="flex items-center gap-1 flex-none text-xs text-gray-600 whitespace-nowrap">
            <span className="text-amber-400 font-bold">★</span>
            <span className="font-semibold">{sp.rating}</span>
            <span className="text-gray-400">({sp.reviews})</span>
          </div>
        </div>

        {/* Capacity + price */}
        <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
          {capacity && (
            <span>
              👥 {capacity.adults} người lớn
              {capacity.children > 0 && ` + ${capacity.children} trẻ em`}
            </span>
          )}
          <span className="text-base font-extrabold text-[#c9a84c]">
            {formatVND(price)}<span className="text-xs font-normal text-gray-400">/đêm</span>
          </span>
        </div>

        {/* Description */}
        {description && (
          <p className="text-xs text-gray-500 mb-2 leading-relaxed line-clamp-2">{description}</p>
        )}

        {/* Top reasons */}
        {room.top_reasons.length > 0 && (
          <ul className="space-y-1 mb-3">
            {room.top_reasons.map((r) => (
              <li key={r} className="flex items-start gap-1.5 text-xs text-gray-600">
                <span className="text-green-500 mt-0.5 flex-none">✓</span> {r}
              </li>
            ))}
          </ul>
        )}

        {/* Amenity chips — badge pastel + icon trực quan */}
        {amenities.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {amenities.slice(0, 4).map((a, i) => (
              <span
                key={a}
                className={`inline-flex items-center gap-1 text-xs border rounded-full px-2 py-0.5 font-medium ${pastelBadgeClass(i)}`}
              >
                <span>{amenityIcon(a)}</span>
                {a}
              </span>
            ))}
            {amenities.length > 4 && (
              <span className="text-xs text-gray-400 self-center">+{amenities.length - 4} nữa</span>
            )}
          </div>
        )}

        {/* Included */}
        {included.length > 0 && (
          <div className="text-xs text-emerald-600 mb-3">
            🎁 Bao gồm: {included.join(' · ')}
          </div>
        )}

        {/* Urgency: last room warning */}
        {sp.rooms_left === 1 && (
          <div className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-3 font-medium">
            ⚡ Phòng cuối cùng — đặt ngay trước khi hết!
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={() => onSelect(fullRoom)}
            className="flex-1 py-2.5 bg-primary-600 text-white text-sm font-semibold rounded-xl hover:bg-primary-700 active:scale-[0.98] transition-all"
          >
            Chọn phòng này
          </button>
          <button
            onClick={() => setShowAlertModal(true)}
            title="Theo dõi giá — nhận thông báo khi giá giảm"
            className="px-3 py-2.5 border border-gray-200 text-gray-500 rounded-xl hover:border-amber-300 hover:text-amber-600 hover:bg-amber-50 transition-colors text-base"
          >
            🔔
          </button>
        </div>

        {showAlertModal && (
          <PriceAlertModal
            roomId={room.id}
            roomName={room.name}
            currentPrice={price}
            onClose={() => setShowAlertModal(false)}
          />
        )}
      </div>
    </div>
  )
}
