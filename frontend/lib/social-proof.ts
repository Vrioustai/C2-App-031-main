export interface SocialProof {
  rating: number
  reviews: number
  badge?: string
  rooms_left: number
  viewers: number
  gradient: string      // Tailwind gradient classes cho image placeholder
  icon: string          // Emoji đại diện cho loại phòng
}

const DATA: Record<string, SocialProof> = {
  'standard-garden-view':  { rating: 4.6, reviews: 234, rooms_left: 4, viewers: 3, gradient: 'from-emerald-400 to-teal-600',    icon: '🌿' },
  'superior-ocean-view':   { rating: 4.7, reviews: 189, badge: 'View biển đẹp nhất', rooms_left: 3, viewers: 5, gradient: 'from-sky-400 to-blue-600',      icon: '🌊' },
  'deluxe-pool-view':      { rating: 4.8, reviews: 156, badge: 'Khách yêu thích',    rooms_left: 2, viewers: 6, gradient: 'from-cyan-500 to-indigo-600',    icon: '🏊' },
  'family-room':           { rating: 4.8, reviews: 128, badge: 'Gia đình yêu thích', rooms_left: 2, viewers: 6, gradient: 'from-amber-400 to-orange-500',   icon: '👨‍👩‍👧‍👦' },
  'deluxe-family-suite':   { rating: 4.9, reviews: 89,  badge: 'Phổ biến nhất',      rooms_left: 1, viewers: 8, gradient: 'from-violet-500 to-purple-700',  icon: '⭐' },
  'honeymoon-suite':       { rating: 4.9, reviews: 67,  badge: 'Lãng mạn nhất',      rooms_left: 2, viewers: 4, gradient: 'from-rose-400 to-pink-600',      icon: '💑' },
  'premium-pool-villa':    { rating: 5.0, reviews: 43,  badge: 'Sang trọng nhất',    rooms_left: 1, viewers: 3, gradient: 'from-green-500 to-emerald-700',  icon: '🏡' },
  'presidential-suite':    { rating: 5.0, reviews: 21,  badge: 'Đỉnh cao xa xỉ',     rooms_left: 1, viewers: 2, gradient: 'from-yellow-500 to-amber-700',   icon: '👑' },
}

const FALLBACK: SocialProof = { rating: 4.7, reviews: 50, rooms_left: 3, viewers: 4, gradient: 'from-blue-400 to-indigo-600', icon: '🏨' }

export function getSocialProof(roomId: string): SocialProof {
  return DATA[roomId] ?? FALLBACK
}
