import { router } from 'expo-router'
import { memo, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { fetchRoom } from '../../lib/api'
import { COLORS, formatVnd } from '../../lib/config'
import type { Room, RoomWithScore } from '../../lib/types'

function scoreColor(score: number): string {
  return score >= 80 ? COLORS.scoreGreen : COLORS.scoreAmber
}

// RoomWithScore từ agent thiếu capacity/location — lấy full record từ KB.
// API lỗi thì vẫn cho đặt với data tối thiểu (booking chỉ cần id + giá).
async function resolveFullRoom(room: RoomWithScore): Promise<Room> {
  try {
    return await fetchRoom(room.id)
  } catch {
    return {
      id: room.id,
      name: room.name,
      type: '',
      capacity: { adults: 2, children: 2, max: 4 },
      price_per_night: room.price_per_night,
      amenities: room.amenities ?? [],
      included: room.included ?? [],
      description: '',
      tags: [],
    }
  }
}

const RoomCard = memo(function RoomCard({ room }: { room: RoomWithScore }) {
  const [loading, setLoading] = useState(false)

  async function handleSelect() {
    if (loading) return
    setLoading(true)
    try {
      const fullRoom = await resolveFullRoom(room)
      router.push({ pathname: '/booking', params: { room: JSON.stringify(fullRoom) } })
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.roomName} numberOfLines={2}>
          {room.name}
        </Text>
        <View style={[styles.scoreBadge, { backgroundColor: scoreColor(room.match_score) }]}>
          <Text style={styles.scoreText}>{room.match_score}%</Text>
        </View>
      </View>
      <Text style={styles.price}>
        {formatVnd(room.price_per_night)} <Text style={styles.priceUnit}>/ đêm</Text>
      </Text>
      {room.top_reasons?.length > 0 && (
        <View style={styles.reasons}>
          {room.top_reasons.map((reason, i) => (
            <View key={i} style={styles.reasonRow}>
              <Text style={styles.reasonCheck}>✓</Text>
              <Text style={styles.reasonText}>{reason}</Text>
            </View>
          ))}
        </View>
      )}
      <TouchableOpacity style={styles.selectButton} onPress={handleSelect} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <Text style={styles.selectButtonText}>Chọn phòng này</Text>
        )}
      </TouchableOpacity>
    </View>
  )
})

interface RoomCardsProps {
  rooms: RoomWithScore[]
  title?: string
}

export const RoomCards = memo(function RoomCards({
  rooms,
  title = 'Phòng phù hợp với bạn',
}: RoomCardsProps) {
  if (!rooms.length) return null
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {rooms.map((room) => (
        <RoomCard key={room.id} room={room} />
      ))}
    </View>
  )
})

const styles = StyleSheet.create({
  container: {
    gap: 8,
    marginTop: 8,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navy,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 6,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  roomName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navy,
  },
  scoreBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  scoreText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  price: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.gold,
  },
  priceUnit: {
    fontSize: 12,
    fontWeight: '400',
    color: COLORS.textMuted,
  },
  reasons: {
    gap: 3,
    marginTop: 2,
  },
  reasonRow: {
    flexDirection: 'row',
    gap: 6,
  },
  reasonCheck: {
    color: COLORS.scoreGreen,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 18,
  },
  reasonText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  selectButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 6,
    minHeight: 40,
    justifyContent: 'center',
  },
  selectButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
})
