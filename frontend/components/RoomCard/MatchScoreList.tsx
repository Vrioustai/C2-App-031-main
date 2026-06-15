'use client'

import { useEffect, useState } from 'react'
import type { RoomWithScore, Room } from '@/lib/types'
import { fetchRooms } from '@/lib/api'
import { MatchScoreCard } from './MatchScoreCard'

interface MatchScoreListProps {
  rooms: RoomWithScore[]
  onSelect: (room: Room) => void
}

export function MatchScoreList({ rooms, onSelect }: MatchScoreListProps) {
  const [roomsDb, setRoomsDb] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetchRooms()
      .then(setRoomsDb)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const enriched = rooms.map((r) => ({
    score: r,
    db: roomsDb.find((d) => d.id === r.id),
  }))

  return (
    <div>
      <h2 className="text-base font-semibold text-gray-800 mb-3">
        🏆 Top {rooms.length} phòng phù hợp với bạn
      </h2>
      <div className="space-y-3">
        {loading
          ? Array.from({ length: rooms.length }).map((_, i) => <SkeletonCard key={i} />)
          : enriched.map(({ score, db }) => (
              <MatchScoreCard key={score.id} room={score} dbRoom={db} onSelect={onSelect} />
            ))}
      </div>
    </div>
  )
}

function SkeletonCard() {
  return (
    <div className="border border-gray-100 rounded-xl p-4 bg-white animate-pulse">
      {/* Header row */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="h-4 bg-gray-200 rounded w-2/5" />
        <div className="h-7 bg-gray-200 rounded-lg w-14" />
      </div>
      {/* Capacity */}
      <div className="h-3 bg-gray-100 rounded w-1/3 mb-3" />
      {/* Description */}
      <div className="space-y-1.5 mb-3">
        <div className="h-3 bg-gray-100 rounded w-full" />
        <div className="h-3 bg-gray-100 rounded w-4/5" />
      </div>
      {/* Reasons */}
      <div className="space-y-1 mb-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-3 bg-gray-100 rounded w-3/4" />
        ))}
      </div>
      {/* Amenity chips */}
      <div className="flex gap-1 mb-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-5 bg-gray-100 rounded-full w-16" />
        ))}
      </div>
      {/* Button */}
      <div className="h-8 bg-gray-200 rounded-lg w-full" />
    </div>
  )
}
