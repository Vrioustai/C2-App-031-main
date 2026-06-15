import { router, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { ChatInput } from '../../components/chat/ChatInput'
import { MessageBubble } from '../../components/chat/MessageBubble'
import { useChatContext } from '../../lib/chat-context'
import { COLORS } from '../../lib/config'
import { loadPendingPayment, type PendingPayment } from '../../lib/pending-payment'
import type { ChatMessage } from '../../lib/types'
import { useKeyboardHeight } from '../../lib/use-keyboard'

const SUGGESTIONS = [
  'Tìm phòng ở Đà Nẵng cho 2 người, ngân sách 5 triệu',
  'Gói honeymoon có gì?',
  'Thời tiết Phú Quốc tuần này thế nào?',
  'Chính sách hủy phòng ra sao?',
]

function EmptyState({ onSuggestion }: { onSuggestion: (text: string) => void }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyLogo}>🏝️</Text>
      <Text style={styles.emptyTitle}>TripNest AI</Text>
      <Text style={styles.emptySubtitle}>
        Trợ lý đặt phòng nghỉ dưỡng — hỏi gì cũng được, từ tìm phòng đến lịch trình.
      </Text>
      <View style={styles.suggestions}>
        {SUGGESTIONS.map((text) => (
          <TouchableOpacity key={text} style={styles.suggestionChip} onPress={() => onSuggestion(text)}>
            <Text style={styles.suggestionText}>{text}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  )
}

export default function ChatScreen() {
  const { messages, isStreaming, error, sendMessage } = useChatContext()
  const listRef = useRef<FlatList<ChatMessage>>(null)
  const keyboardHeight = useKeyboardHeight()
  const [pending, setPending] = useState<PendingPayment | null>(null)

  // Mỗi lần tab chat được focus, kiểm tra có phiên thanh toán dang dở còn hạn không
  // (vd app từng bị OS kill khi đang ở màn QR) → hiện banner cho phép tiếp tục.
  useFocusEffect(
    useCallback(() => {
      let active = true
      loadPendingPayment().then((p) => active && setPending(p))
      return () => {
        active = false
      }
    }, [])
  )

  useEffect(() => {
    if (!messages.length) return
    // Theo sát đáy khi stream: animated=false để không chồng animation gây giật;
    // animated=true khi đã xong / có tin nhắn mới cho mượt.
    const id = requestAnimationFrame(() =>
      listRef.current?.scrollToEnd({ animated: !isStreaming })
    )
    return () => cancelAnimationFrame(id)
  }, [messages, isStreaming])

  useEffect(() => {
    if (keyboardHeight > 0 && messages.length) {
      listRef.current?.scrollToEnd({ animated: true })
    }
  }, [keyboardHeight, messages.length])

  const renderItem = useCallback(
    ({ item, index }: { item: ChatMessage; index: number }) => (
      <MessageBubble message={item} isStreaming={isStreaming && index === messages.length - 1} />
    ),
    [isStreaming, messages.length]
  )

  return (
    <View style={[styles.container, { paddingBottom: keyboardHeight }]}>
      {pending && (
        <TouchableOpacity
          style={styles.resumeBanner}
          onPress={() => router.push('/booking')}
          activeOpacity={0.85}
        >
          <Text style={styles.resumeText} numberOfLines={1}>
            💳 Thanh toán đang chờ · {pending.qr.roomName}
          </Text>
          <Text style={styles.resumeCta}>Tiếp tục →</Text>
        </TouchableOpacity>
      )}
      {messages.length === 0 ? (
        <EmptyState onSuggestion={sendMessage} />
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          // Tinh chỉnh ảo hoá cho chat: ít item nhưng cao + dài. Không dùng
          // getItemLayout vì chiều cao động (bubble + card không cố định).
          initialNumToRender={8}
          maxToRenderPerBatch={6}
          windowSize={11}
          updateCellsBatchingPeriod={50}
        />
      )}
      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
      <ChatInput onSend={sendMessage} disabled={isStreaming} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContent: {
    padding: 12,
    gap: 12,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  emptyLogo: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.navy,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 12,
  },
  suggestions: {
    gap: 8,
    width: '100%',
  },
  suggestionChip: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  suggestionText: {
    fontSize: 13,
    color: COLORS.navy,
  },
  resumeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: '#fffbeb',
    borderBottomWidth: 1,
    borderBottomColor: '#fde68a',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  resumeText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#92400e',
  },
  resumeCta: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.navy,
  },
  errorBanner: {
    backgroundColor: '#fef2f2',
    borderTopWidth: 1,
    borderTopColor: '#fecaca',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#b91c1c',
  },
})
