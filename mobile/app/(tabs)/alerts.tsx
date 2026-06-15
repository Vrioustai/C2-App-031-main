import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { deletePriceAlert, fetchPriceAlerts, type PriceAlert } from '../../lib/api'
import { COLORS, formatVnd } from '../../lib/config'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const EMAIL_STORAGE_KEY = 'tripnest_alert_email'

function displayDate(iso: string): string {
  const d = new Date(iso)
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`
}

function AlertCard({ alert, onCancel }: { alert: PriceAlert; onCancel: (id: string) => void }) {
  const discountPct = Math.round((1 - alert.target_price / alert.current_price) * 100)
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.roomName} numberOfLines={1}>{alert.room_name}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>-{discountPct}%</Text>
        </View>
      </View>
      <Text style={styles.priceLine}>
        {formatVnd(alert.current_price)} → <Text style={styles.targetPrice}>{formatVnd(alert.target_price)}</Text>/đêm
      </Text>
      <Text style={styles.expiry}>Hết hạn theo dõi: {displayDate(alert.expires_at)}</Text>
      <TouchableOpacity style={styles.cancelBtn} onPress={() => onCancel(alert.alert_id)}>
        <Text style={styles.cancelText}>Hủy theo dõi</Text>
      </TouchableOpacity>
    </View>
  )
}

export default function AlertsScreen() {
  const [email, setEmail] = useState('')
  const [alerts, setAlerts] = useState<PriceAlert[]>([])
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')

  // Email đã lưu từ lần đăng ký alert trước → tự load danh sách luôn
  useEffect(() => {
    AsyncStorage.getItem(EMAIL_STORAGE_KEY)
      .then((saved) => {
        if (saved) {
          setEmail(saved)
          loadAlerts(saved)
        }
      })
      .catch(() => {})
  }, [])

  async function loadAlerts(emailValue: string) {
    if (!EMAIL_RE.test(emailValue.trim())) {
      setError('Email không hợp lệ')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetchPriceAlerts(emailValue)
      setAlerts(res.alerts)
      setLoaded(true)
      AsyncStorage.setItem(EMAIL_STORAGE_KEY, emailValue.trim()).catch(() => {})
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được danh sách')
    } finally {
      setLoading(false)
    }
  }

  async function handleCancel(alertId: string) {
    try {
      await deletePriceAlert(alertId)
      setAlerts((list) => list.filter((a) => a.alert_id !== alertId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không hủy được alert')
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.lookupBox}>
        <Text style={styles.lookupLabel}>Email đã đăng ký theo dõi giá</Text>
        <View style={styles.lookupRow}>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="email@example.com"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            returnKeyType="search"
            onSubmitEditing={() => loadAlerts(email)}
          />
          <TouchableOpacity
            style={[styles.lookupBtn, loading && styles.btnDisabled]}
            onPress={() => loadAlerts(email)}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.lookupBtnText}>Xem</Text>
            )}
          </TouchableOpacity>
        </View>
        {error !== '' && <Text style={styles.error}>{error}</Text>}
      </View>

      <FlatList
        data={alerts}
        keyExtractor={(a) => a.alert_id}
        renderItem={({ item }) => <AlertCard alert={item} onCancel={handleCancel} />}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🔕</Text>
            <Text style={styles.emptyText}>
              {loaded
                ? 'Chưa có phòng nào đang theo dõi giá'
                : 'Nhập email để xem các phòng đang theo dõi'}
            </Text>
            <Text style={styles.emptyHint}>
              Bấm nút 🔔 trên thẻ phòng ở tab Khám phá để đăng ký theo dõi giá.
            </Text>
          </View>
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  lookupBox: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    padding: 12,
    gap: 8,
  },
  lookupLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  lookupRow: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.textDark,
    backgroundColor: COLORS.background,
  },
  lookupBtn: {
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    opacity: 0.5,
  },
  lookupBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  error: {
    fontSize: 12,
    color: '#b91c1c',
  },
  listContent: {
    padding: 12,
    gap: 12,
    flexGrow: 1,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roomName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.navy,
  },
  badge: {
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
  },
  priceLine: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  targetPrice: {
    fontWeight: '700',
    color: COLORS.gold,
  },
  expiry: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  cancelBtn: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 2,
  },
  cancelText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#b91c1c',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 32,
  },
  emptyEmoji: {
    fontSize: 36,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textDark,
    textAlign: 'center',
  },
  emptyHint: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
})
