import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { createPriceAlert, registerPushToken } from '../lib/api'
import { COLORS, formatVnd } from '../lib/config'
import { notifyNow, registerForPushNotificationsAsync } from '../lib/notifications'
import type { Room } from '../lib/types'

/** Lấy push token và gắn vào email — để backend đẩy thông báo khi giá giảm.
 *  Im lặng nếu chạy Expo Go / simulator / chưa eas init (token = null). */
async function bindPushToken(email: string): Promise<void> {
  try {
    const token = await registerForPushNotificationsAsync()
    if (token) await registerPushToken(token, email, Platform.OS)
  } catch {
    // Remote push là kênh phụ — không ảnh hưởng đăng ký alert
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const EMAIL_STORAGE_KEY = 'tripnest_alert_email'

// Preset thay cho slider của web — RN core không có slider, không thêm dep
const DISCOUNT_PRESETS = [10, 20, 30] as const

interface PriceAlertModalProps {
  room: Room | null
  onClose: () => void
}

export function PriceAlertModal({ room, onClose }: PriceAlertModalProps) {
  const [email, setEmail] = useState('')
  const [discountPct, setDiscountPct] = useState<number>(10)
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    AsyncStorage.getItem(EMAIL_STORAGE_KEY)
      .then((saved) => saved && setEmail(saved))
      .catch(() => {})
  }, [])

  // Reset state mỗi lần mở cho phòng mới
  useEffect(() => {
    if (room) {
      setStatus('idle')
      setErrorMsg('')
      setDiscountPct(10)
    }
  }, [room])

  if (!room) return null

  const currentPrice = room.price_per_night
  const targetPrice = Math.floor((currentPrice * (100 - discountPct)) / 100 / 1000) * 1000

  async function handleSubmit() {
    if (!room || !EMAIL_RE.test(email.trim())) {
      setErrorMsg('Email không hợp lệ')
      setStatus('error')
      return
    }
    setStatus('loading')
    setErrorMsg('')
    try {
      await createPriceAlert({
        room_id: room.id,
        room_name: room.name,
        current_price: currentPrice,
        target_price: targetPrice,
        email: email.trim(),
      })
      AsyncStorage.setItem(EMAIL_STORAGE_KEY, email.trim()).catch(() => {})
      setStatus('success')
      notifyNow(
        '🔔 Đã bật theo dõi giá',
        `${room.name} — báo khi giá xuống ${formatVnd(targetPrice)}/đêm`
      )
      // Đăng ký nhận push từ xa khi giá thật sự giảm (dev/preview/prod build)
      void bindPushToken(email.trim())
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể kết nối server')
      setStatus('error')
    }
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>

          {status === 'success' ? (
            <View style={styles.successBox}>
              <Text style={styles.successEmoji}>🔔</Text>
              <Text style={styles.successTitle}>Đã đăng ký thành công!</Text>
              <Text style={styles.successDesc}>
                Chúng tôi sẽ gửi thông báo đẩy khi giá{' '}
                <Text style={styles.bold}>{room.name}</Text> giảm xuống{' '}
                <Text style={[styles.bold, styles.goldText]}>{formatVnd(targetPrice)}</Text>/đêm
              </Text>
              <TouchableOpacity style={styles.submitBtn} onPress={onClose}>
                <Text style={styles.submitText}>Đã hiểu</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.header}>
                <Text style={styles.headerIcon}>🔔</Text>
                <View style={styles.headerText}>
                  <Text style={styles.title}>Theo dõi giá</Text>
                  <Text style={styles.roomName} numberOfLines={1}>{room.name}</Text>
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Giá hiện tại</Text>
                <Text style={styles.currentPrice}>
                  {formatVnd(currentPrice)}<Text style={styles.perNight}>/đêm</Text>
                </Text>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Thông báo khi giá giảm</Text>
                <View style={styles.presetRow}>
                  {DISCOUNT_PRESETS.map((pct) => (
                    <TouchableOpacity
                      key={pct}
                      style={[styles.presetBtn, discountPct === pct && styles.presetActive]}
                      onPress={() => setDiscountPct(pct)}
                    >
                      <Text style={[styles.presetText, discountPct === pct && styles.presetTextActive]}>
                        -{pct}%
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.targetPreview}>
                  → Giá mục tiêu: <Text style={styles.goldText}>{formatVnd(targetPrice)}</Text>/đêm
                </Text>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Email nhận thông báo</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="email@example.com"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              {status === 'error' && <Text style={styles.error}>{errorMsg}</Text>}

              <TouchableOpacity
                style={[styles.submitBtn, status === 'loading' && styles.submitDisabled]}
                onPress={handleSubmit}
                disabled={status === 'loading'}
              >
                {status === 'loading' ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.submitText}>🔔 Đăng ký theo dõi giá</Text>
                )}
              </TouchableOpacity>

              <Text style={styles.hint}>Nhận thông báo đẩy khi giá giảm. Hủy bất cứ lúc nào.</Text>
            </>
          )}
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 20,
    width: '100%',
    maxWidth: 380,
    gap: 14,
  },
  closeBtn: {
    position: 'absolute',
    top: 12,
    right: 14,
    zIndex: 1,
    padding: 4,
  },
  closeText: {
    fontSize: 16,
    color: COLORS.textMuted,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingRight: 24,
  },
  headerIcon: {
    fontSize: 24,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navy,
  },
  roomName: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  currentPrice: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.navy,
  },
  perNight: {
    fontSize: 12,
    fontWeight: '400',
    color: COLORS.textMuted,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  presetActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  presetText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  presetTextActive: {
    color: '#fff',
  },
  targetPreview: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  goldText: {
    color: COLORS.gold,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textDark,
  },
  error: {
    fontSize: 12,
    color: '#b91c1c',
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    padding: 10,
  },
  submitBtn: {
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  submitDisabled: {
    opacity: 0.5,
  },
  submitText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  hint: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  successBox: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  successEmoji: {
    fontSize: 36,
  },
  successTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navy,
  },
  successDesc: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
  bold: {
    fontWeight: '700',
    color: COLORS.textDark,
  },
})
