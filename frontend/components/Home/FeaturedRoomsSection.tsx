'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { formatVND, amenityIcon, pastelBadgeClass } from '@/lib/utils'
import type { Room } from '@/lib/types'
import { fetchRooms } from '@/lib/api'

const TAG_LABELS: Record<string, string> = {
  couple: 'Cặp đôi',
  honeymoon: 'Honeymoon',
  family: 'Gia đình',
  'kids-friendly': 'Trẻ em',
  'budget-friendly': 'Tiết kiệm',
  business: 'Công tác',
  'pool-view': 'View hồ bơi',
  'ocean-view': 'View biển',
}

function RoomCard({ room }: { room: Room }) {
  const [imgError, setImgError] = useState(false)
  const imageUrl = room.images?.[0]
  const showImage = !!imageUrl && !imgError
  const tag = room.tags[0] ? (TAG_LABELS[room.tags[0]] ?? room.tags[0]) : null

  return (
    <div className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col">
      {/* Image */}
      <div className="relative h-52 overflow-hidden shrink-0">
        {showImage ? (
          <Image
            src={imageUrl}
            alt={room.name}
            fill
            sizes="(max-width: 640px) 100vw, 380px"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center text-5xl">
            🏖️
          </div>
        )}
        {/* Tag badge */}
        {tag && (
          <div className="absolute top-3 left-3 bg-primary-600/90 backdrop-blur-sm text-white text-xs font-semibold px-2.5 py-1 rounded-full">
            {tag}
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-bold text-gray-900 mb-1 text-base">{room.name}</h3>
        <p className="text-sm text-gray-500 line-clamp-2 mb-3 flex-1 leading-relaxed">
          {room.description}
        </p>

        {/* Amenities — badge pastel + icon trực quan */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          {room.amenities.slice(0, 3).map((a, i) => (
            <span
              key={a}
              className={`inline-flex items-center gap-1 text-xs border rounded-full px-2.5 py-1 font-medium ${pastelBadgeClass(i)}`}
            >
              <span>{amenityIcon(a)}</span>
              {a}
            </span>
          ))}
          {room.amenities.length > 3 && (
            <span className="text-xs text-gray-400 self-center">+{room.amenities.length - 3}</span>
          )}
        </div>

        {/* Footer: giá nổi bật + capacity */}
        <div className="flex items-end justify-between mb-4">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-gray-400">Giá chỉ từ</p>
            <p className="text-xl font-extrabold text-[#c9a84c] leading-tight">
              {formatVND(room.price_per_night)}
              <span className="text-xs font-normal text-gray-400"> /đêm</span>
            </p>
          </div>
          <span className="text-xs text-gray-500 pb-0.5">👥 Tối đa {room.capacity.max} người</span>
        </div>

        <button
          onClick={() => window.dispatchEvent(new CustomEvent('tripnest:openchat', { detail: { msg: `Tôi muốn xem thêm về phòng ${room.name} và đặt phòng` } }))}
          className="block w-full text-center py-2.5 bg-primary-600 hover:bg-primary-700 active:scale-[0.98] text-white text-sm font-semibold rounded-xl transition-all"
        >
          Hỏi về phòng này
        </button>
      </div>
    </div>
  )
}

// Skeleton while loading
function RoomCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-sm animate-pulse">
      <div className="h-52 bg-gray-200" />
      <div className="p-4 space-y-3">
        <div className="h-4 bg-gray-200 rounded w-3/4" />
        <div className="h-3 bg-gray-200 rounded w-full" />
        <div className="h-3 bg-gray-200 rounded w-5/6" />
        <div className="h-9 bg-gray-200 rounded-xl mt-4" />
      </div>
    </div>
  )
}

export function FeaturedRoomsSection() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchRooms()
      .then(data => {
        // Pick 3 diverse rooms: one couple, one family, one premium
        const couple = data.find(r => r.tags.includes('couple') && !r.tags.includes('honeymoon'))
        const family = data.find(r => r.tags.includes('family'))
        const premium = data.find(r => r.tags.includes('honeymoon') || r.price_per_night >= 3000000)
        const featured = [couple, family, premium].filter(Boolean) as Room[]
        // Fallback: just show first 3
        setRooms(featured.length >= 3 ? featured : data.slice(0, 3))
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (!loading && rooms.length === 0) return null

  return (
    <section id="rooms" className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Phòng Nổi Bật</h2>
            <p className="text-gray-500">Được lựa chọn nhiều nhất bởi khách nghỉ dưỡng</p>
          </div>
          <Link
            href="/hotels"
            className="hidden sm:block text-sm text-primary-600 font-semibold hover:underline"
          >
            Xem tất cả →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading
            ? [0, 1, 2].map(i => <RoomCardSkeleton key={i} />)
            : rooms.map(room => <RoomCard key={room.id} room={room} />)}
        </div>
      </div>
    </section>
  )
}
