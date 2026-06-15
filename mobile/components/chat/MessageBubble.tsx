import { router } from 'expo-router'
import { memo, useMemo } from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { COLORS, formatVnd } from '../../lib/config'
import { processAiContent, tryParseContentView } from '../../lib/parse-stream'
import type { ChatMessage, ContentView } from '../../lib/types'
import { AgentSteps } from './AgentSteps'
import { ItineraryCard } from './ItineraryCard'
import { MarkdownLite } from './MarkdownLite'
import { RoomCards } from './RoomCards'

function ContentViewBlock({ view, displayText }: { view: ContentView; displayText?: string }) {
  if (!view) return null
  switch (view.type) {
    case 'match_scores':
      return <RoomCards rooms={view.rooms} />
    case 'comparison':
      return <RoomCards rooms={view.rooms} title="So sánh phòng" />
    case 'itinerary':
      return (
        <ItineraryCard
          city={view.city}
          days={view.days}
          adults={view.adults}
          children={view.children}
          sources={view.sources}
          itineraryText={displayText}
        />
      )
    case 'packages':
      return (
        <View style={styles.packages}>
          {view.packages.map((pkg) => (
            <View key={pkg.id} style={styles.packageCard}>
              <Text style={styles.packageName}>{pkg.name}</Text>
              <Text style={styles.packagePrice}>
                {formatVnd(pkg.price)}{' '}
                {pkg.original_price > pkg.price && (
                  <Text style={styles.packageOriginal}>{formatVnd(pkg.original_price)}</Text>
                )}
              </Text>
              {pkg.includes.slice(0, 4).map((item, i) => (
                <Text key={i} style={styles.packageItem}>
                  • {item}
                </Text>
              ))}
            </View>
          ))}
        </View>
      )
    case 'booking_form':
      return (
        <View style={styles.bookingCard}>
          <Text style={styles.bookingRoomName}>{view.room.name}</Text>
          <Text style={styles.bookingPrice}>
            {formatVnd(view.room.price_per_night)} <Text style={styles.bookingPriceUnit}>/ đêm</Text>
          </Text>
          <TouchableOpacity
            style={styles.bookingButton}
            onPress={() =>
              router.push({ pathname: '/booking', params: { room: JSON.stringify(view.room) } })
            }
          >
            <Text style={styles.bookingButtonText}>🛎️ Đặt phòng ngay</Text>
          </TouchableOpacity>
        </View>
      )
    case 'combo':
      return (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            🛎️ Combo trên app đang được hoàn thiện — bạn có thể tiếp tục đặt trên web TripNest.
          </Text>
        </View>
      )
    default:
      return null
  }
}

interface MessageBubbleProps {
  message: ChatMessage
  isStreaming: boolean
}

// memo: lịch sử chat re-render theo từng chunk stream — bubble đã hoàn thành
// có props không đổi nên bỏ qua toàn bộ regex parse bên trong.
export const MessageBubble = memo(function MessageBubble({ message, isStreaming }: MessageBubbleProps) {
  const isUser = message.role === 'user'

  const processed = useMemo(
    () => (isUser ? null : processAiContent(message.content)),
    [isUser, message.content]
  )
  // Chỉ parse content view khi đã stream xong — JSON block chưa đóng parse fail vô ích
  const contentView = useMemo(
    () => (isUser || isStreaming ? null : tryParseContentView(message.content)),
    [isUser, isStreaming, message.content]
  )

  if (isUser) {
    // Sentinel nội bộ (kích hoạt itinerary sau thanh toán) — không hiển thị
    if (message.content.startsWith('__PAYMENT_SUCCESS__')) return null
    return (
      <View style={styles.userRow}>
        <View style={styles.userBubble}>
          <Text style={styles.userText}>{message.content}</Text>
        </View>
      </View>
    )
  }

  const { steps, display } = processed!
  const completedSteps = isStreaming && steps.length > 0 ? steps.slice(0, -1) : steps
  const activeStep = isStreaming && steps.length > 0 ? steps[steps.length - 1] : null
  const isThinking = isStreaming && steps.length === 0 && display === ''

  return (
    <View style={styles.aiRow}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>T</Text>
      </View>
      <View style={styles.aiColumn}>
        {isThinking && (
          <View style={styles.thinking}>
            <ActivityIndicator size={12} color={COLORS.chipActiveText} />
            <Text style={styles.thinkingText}>AI đang xử lý...</Text>
          </View>
        )}
        <AgentSteps completed={completedSteps} active={activeStep} />
        {display !== '' && (
          <View style={styles.aiBubble}>
            <MarkdownLite content={display} />
          </View>
        )}
        <ContentViewBlock view={contentView} displayText={display} />
      </View>
    </View>
  )
})

const styles = StyleSheet.create({
  userRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  userBubble: {
    maxWidth: '80%',
    backgroundColor: COLORS.bubbleUser,
    borderRadius: 18,
    borderBottomRightRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userText: {
    color: '#fff',
    fontSize: 14,
    lineHeight: 20,
  },
  aiRow: {
    flexDirection: 'row',
    gap: 8,
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  avatarText: {
    color: COLORS.gold,
    fontSize: 12,
    fontWeight: '700',
  },
  aiColumn: {
    flex: 1,
    maxWidth: '88%',
    gap: 4,
  },
  thinking: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.chipActiveBg,
    borderWidth: 1,
    borderColor: COLORS.chipActiveBorder,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  thinkingText: {
    color: COLORS.chipActiveText,
    fontSize: 12,
  },
  aiBubble: {
    backgroundColor: COLORS.bubbleAi,
    borderRadius: 18,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#f3f4f6',
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  packages: {
    gap: 8,
    marginTop: 8,
  },
  packageCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 4,
  },
  packageName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navy,
  },
  packagePrice: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.gold,
  },
  packageOriginal: {
    fontSize: 12,
    fontWeight: '400',
    color: COLORS.textMuted,
    textDecorationLine: 'line-through',
  },
  packageItem: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  notice: {
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
  },
  bookingCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.gold,
    padding: 14,
    gap: 6,
    marginTop: 8,
  },
  bookingRoomName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navy,
  },
  bookingPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.gold,
  },
  bookingPriceUnit: {
    fontSize: 12,
    fontWeight: '400',
    color: COLORS.textMuted,
  },
  bookingButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  bookingButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  noticeText: {
    fontSize: 13,
    color: '#92400e',
    lineHeight: 19,
  },
})
