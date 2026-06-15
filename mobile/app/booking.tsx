import DateTimePicker from '@react-native-community/datetimepicker'
import * as Clipboard from 'expo-clipboard'
import { Stack, router, useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { confirmPayment, createBooking, createVietQR } from '../lib/api'
import { useChatContext } from '../lib/chat-context'
import { COLORS, formatVnd } from '../lib/config'
import { ensureNotificationPermission, notifyNow, scheduleCheckinReminder } from '../lib/notifications'
import {
  clearPendingPayment,
  loadPendingPayment,
  savePendingPayment,
  type QrState,
} from '../lib/pending-payment'
import type { Room } from '../lib/types'
import { useCountdown } from '../lib/use-countdown'
import { useKeyboardHeight } from '../lib/use-keyboard'

const PHONE_RE = /^(\+84|0)[0-9]{9,10}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const QR_TTL = 15 * 60 // giây

// Dựng YYYY-MM-DD từ giờ LOCAL — KHÔNG dùng toISOString() (giờ UTC) vì ở VN
// (UTC+7) nửa đêm local sẽ bị lùi về ngày hôm trước → lệch ngày check-in.
function toIsoDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function displayDate(iso: string): string {
  return iso ? iso.split('-').reverse().join('/') : 'Chọn ngày'
}

interface FormState {
  guest_name: string
  guest_phone: string
  guest_email: string
  checkin: string
  checkout: string
  adults: number
  children: number
  special_req: string
}

export default function BookingScreen() {
  const params = useLocalSearchParams<{ room?: string }>()
  const { sessionId, sendMessage } = useChatContext()
  const keyboardHeight = useKeyboardHeight()

  const room: Room | null = useMemo(() => {
    try {
      return params.room ? (JSON.parse(params.room) as Room) : null
    } catch {
      return null
    }
  }, [params.room])

  const today = toIsoDate(new Date())
  const [form, setForm] = useState<FormState>({
    guest_name: '',
    guest_phone: '',
    guest_email: '',
    checkin: today,
    checkout: '',
    adults: 2,
    children: 0,
    special_req: '',
  })
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({})
  const [datePicker, setDatePicker] = useState<'checkin' | 'checkout' | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState('')
  const [qr, setQr] = useState<QrState | null>(null)
  const [paid, setPaid] = useState<{ emailSent: boolean; points: number } | null>(null)
  // session dùng cho confirmPayment: mặc định là session hiện tại, nhưng khi
  // KHÔI PHỤC sau khi app bị kill thì dùng session đã lưu cùng phiên thanh toán.
  const [activeSessionId, setActiveSessionId] = useState(sessionId)
  // hydrated=false trong lúc đang đọc pending payment lúc khởi động (cold start).
  const [hydrated, setHydrated] = useState(false)
  // Tránh tạo booking trùng khi createVietQR lỗi rồi user bấm thử lại với cùng dữ liệu.
  const lastBookingRef = useRef<{ sig: string; id: string; code: string } | null>(null)

  // Khôi phục phiên thanh toán dang dở (vd OS kill app khi QR còn hạn).
  useEffect(() => {
    let cancelled = false
    loadPendingPayment().then((pending) => {
      if (cancelled) return
      // Chỉ khôi phục khi màn này mở mà không có sẵn QR (tránh đè phiên mới).
      if (pending && !qr) {
        setQr(pending.qr)
        setActiveSessionId(pending.sessionId)
      }
      setHydrated(true)
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handlePaymentSuccess(emailSent: boolean, points: number) {
    if (!qr) return
    setPaid({ emailSent, points })
    await clearPendingPayment()
    // Kích hoạt AI gợi ý lịch trình trong chat (cùng convention với web).
    // qr tự chứa dữ liệu nên hoạt động cả khi khôi phục (không còn room/form).
    sendMessage(`__PAYMENT_SUCCESS__${qr.city}:${qr.nights}:${qr.adults}:${qr.children}`)
    // Xin quyền MỘT lần rồi mới lên lịch — tránh 2 helper cùng bật prompt (race).
    const granted = await ensureNotificationPermission()
    if (!granted) return
    await notifyNow(
      '🎉 Thanh toán thành công!',
      `Đã xác nhận đặt ${qr.roomName}. Email xác nhận đang được gửi.`
    )
    await scheduleCheckinReminder(qr.roomName, qr.checkin)
  }

  // ── Điều hướng theo trạng thái (đặt TRƯỚC phần form để khôi phục QR cả khi
  //    không có room param từ navigation) ──
  if (paid && qr) {
    return <PaidView confirmationCode={qr.confirmationCode} emailSent={paid.emailSent} points={paid.points} />
  }
  if (qr) {
    return <QrView qr={qr} sessionId={activeSessionId} onSuccess={handlePaymentSuccess} />
  }
  if (!hydrated) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.navy} />
      </View>
    )
  }
  if (!room) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Thiếu thông tin phòng — quay lại chat và thử lại.</Text>
      </View>
    )
  }

  const nights =
    form.checkin && form.checkout
      ? Math.max(
          0,
          Math.round(
            (new Date(form.checkout).getTime() - new Date(form.checkin).getTime()) / 86_400_000
          )
        )
      : 0
  const total = room.price_per_night * nights
  const cannotSubmit = submitting || nights < 1

  function setField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [field]: value }))
    setErrors((e) => ({ ...e, [field]: undefined }))
  }

  function validate(): boolean {
    const e: Partial<Record<keyof FormState, string>> = {}
    if (form.guest_name.trim().length < 2) e.guest_name = 'Vui lòng nhập họ tên đầy đủ'
    if (!PHONE_RE.test(form.guest_phone.trim())) e.guest_phone = 'SĐT không hợp lệ (VD: 0901234567)'
    if (!EMAIL_RE.test(form.guest_email.trim())) e.guest_email = 'Email không hợp lệ'
    if (!form.checkout) e.checkout = 'Chọn ngày check-out'
    else if (form.checkout <= form.checkin) e.checkout = 'Check-out phải sau check-in'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit() {
    if (!validate() || submitting || !room) return
    setSubmitting(true)
    setServerError('')
    try {
      // Dedupe: nếu cùng dữ liệu với lần trước (createVietQR lỗi giữa chừng),
      // tái dùng booking đã tạo thay vì sinh booking "rác" mới trên server.
      const sig = JSON.stringify([
        room.id, form.checkin, form.checkout, form.adults, form.children, total,
        form.guest_email.trim(),
      ])
      let bookingId: string
      let confirmationCode: string
      if (lastBookingRef.current?.sig === sig) {
        bookingId = lastBookingRef.current.id
        confirmationCode = lastBookingRef.current.code
      } else {
        const booking = await createBooking({
          session_id: sessionId,
          guest_name: form.guest_name.trim(),
          guest_phone: form.guest_phone.trim(),
          guest_email: form.guest_email.trim(),
          room_id: room.id,
          checkin: form.checkin,
          checkout: form.checkout,
          adults: form.adults,
          children: form.children,
          total_price: total,
          special_req: form.special_req.trim() || undefined,
        })
        bookingId = booking.id
        confirmationCode = booking.confirmation_code
        lastBookingRef.current = { sig, id: bookingId, code: confirmationCode }
      }
      const qrRes = await createVietQR(bookingId, total)
      const newQr: QrState = {
        qrDataUrl: qrRes.qr_data_url,
        amount: qrRes.amount,
        bookingId,
        confirmationCode,
        nights,
        deadlineMs: Date.now() + QR_TTL * 1000,
        roomName: room.name,
        city: room.location?.city ?? 'Đà Nẵng',
        checkin: form.checkin,
        adults: form.adults,
        children: form.children,
      }
      setQr(newQr)
      savePendingPayment({ qr: newQr, sessionId })
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.formContent, { paddingBottom: keyboardHeight + 24 }]}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ title: 'Đặt phòng' }} />

      {/* Tóm tắt phòng */}
      <View style={styles.roomSummary}>
        <Text style={styles.roomName}>{room.name}</Text>
        <Text style={styles.roomPrice}>
          {formatVnd(room.price_per_night)}/đêm
          {nights > 0 && <Text style={styles.roomTotal}>  ·  {nights} đêm = {formatVnd(total)}</Text>}
        </Text>
      </View>

      <Field label="Họ và tên *" error={errors.guest_name}>
        <TextInput
          style={[styles.input, !!errors.guest_name && styles.inputError]}
          value={form.guest_name}
          onChangeText={(v) => setField('guest_name', v)}
          placeholder="Nguyễn Văn A"
          placeholderTextColor={COLORS.textMuted}
        />
      </Field>

      <Field label="Số điện thoại *" error={errors.guest_phone}>
        <TextInput
          style={[styles.input, !!errors.guest_phone && styles.inputError]}
          value={form.guest_phone}
          onChangeText={(v) => setField('guest_phone', v)}
          placeholder="0901234567"
          placeholderTextColor={COLORS.textMuted}
          keyboardType="phone-pad"
        />
      </Field>

      <Field label="Email *" error={errors.guest_email}>
        <TextInput
          style={[styles.input, !!errors.guest_email && styles.inputError]}
          value={form.guest_email}
          onChangeText={(v) => setField('guest_email', v)}
          placeholder="email@example.com"
          placeholderTextColor={COLORS.textMuted}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </Field>

      <View style={styles.row}>
        <Field label="Check-in *" style={styles.rowItem}>
          <TouchableOpacity
            style={styles.input}
            onPress={() => setDatePicker('checkin')}
          >
            <Text style={styles.dateText}>{displayDate(form.checkin)}</Text>
          </TouchableOpacity>
        </Field>
        <Field label="Check-out *" error={errors.checkout} style={styles.rowItem}>
          <TouchableOpacity
            style={[styles.input, !!errors.checkout && styles.inputError]}
            onPress={() => setDatePicker('checkout')}
          >
            <Text style={[styles.dateText, !form.checkout && styles.datePlaceholder]}>
              {displayDate(form.checkout)}
            </Text>
          </TouchableOpacity>
        </Field>
      </View>

      {datePicker && (
        <DateTimePicker
          value={
            datePicker === 'checkin'
              ? new Date(form.checkin)
              : new Date(form.checkout || form.checkin)
          }
          mode="date"
          minimumDate={datePicker === 'checkin' ? new Date(today) : new Date(form.checkin)}
          // v9: onChange deprecated → onValueChange (chọn ngày) + onDismiss (đóng)
          onValueChange={(_event, date) => {
            setField(datePicker, toIsoDate(date))
            setDatePicker(null)
          }}
          onDismiss={() => setDatePicker(null)}
        />
      )}

      <View style={styles.row}>
        <Field label="Người lớn" style={styles.rowItem}>
          <Stepper
            value={form.adults}
            min={1}
            max={6}
            onChange={(v) => setField('adults', v)}
          />
        </Field>
        <Field label="Trẻ em" style={styles.rowItem}>
          <Stepper
            value={form.children}
            min={0}
            max={4}
            onChange={(v) => setField('children', v)}
          />
        </Field>
      </View>

      <Field label="Yêu cầu đặc biệt">
        <TextInput
          style={[styles.input, styles.textArea]}
          value={form.special_req}
          onChangeText={(v) => setField('special_req', v)}
          placeholder="VD: phòng tầng cao, nôi cho bé..."
          placeholderTextColor={COLORS.textMuted}
          multiline
        />
      </Field>

      {serverError !== '' && <Text style={styles.serverError}>{serverError}</Text>}

      <TouchableOpacity
        style={[styles.submitButton, cannotSubmit && styles.submitDisabled]}
        onPress={handleSubmit}
        disabled={cannotSubmit}
      >
        {submitting ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <Text style={styles.submitText}>
            {nights > 0 ? `Xác nhận & thanh toán ${formatVnd(total)}` : 'Xác nhận & thanh toán'}
          </Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  )
}

/* ── VietQR ── */

function QrView({
  qr,
  sessionId,
  onSuccess,
}: {
  qr: QrState
  sessionId: string
  onSuccess: (emailSent: boolean, points: number) => void
}) {
  // Đếm ngược theo deadline tuyệt đối (lưu trong qr) — đúng cả khi app bị
  // background hoặc khôi phục sau khi bị kill (xem useCountdown).
  const seconds = useCountdown(QR_TTL, qr.deadlineMs)
  const [copied, setCopied] = useState(false)
  const [simulating, setSimulating] = useState(false)
  const [payError, setPayError] = useState('')
  const [imgError, setImgError] = useState(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Dọn timer "đã sao chép" nếu unmount trong 2s (vd thanh toán xong → đổi view).
  useEffect(() => () => {
    if (copyTimer.current) clearTimeout(copyTimer.current)
  }, [])

  const expired = seconds <= 0

  // QR hết hạn → xoá phiên đã lưu để banner "tiếp tục thanh toán" không hiện lại.
  useEffect(() => {
    if (expired) clearPendingPayment()
  }, [expired])
  const mins = Math.floor(seconds / 60)
  const secs = (seconds % 60).toString().padStart(2, '0')
  const transferContent = `TRIPNEST ${qr.confirmationCode}`

  async function handleCopy() {
    try {
      await Clipboard.setStringAsync(transferContent)
      setCopied(true)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard hiếm khi lỗi — không cần báo, bỏ qua
    }
  }

  async function handleSimulate() {
    setSimulating(true)
    setPayError('')
    try {
      const result = await confirmPayment(qr.bookingId, qr.confirmationCode, sessionId)
      onSuccess(result.email_sent, result.points_earned ?? 0)
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'Xác nhận thất bại, vui lòng thử lại')
    } finally {
      setSimulating(false)
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.qrContent}>
      <Stack.Screen options={{ title: 'Thanh toán' }} />
      <Text style={styles.qrSuccessBadge}>✅</Text>
      <Text style={styles.qrTitle}>Đặt phòng thành công!</Text>
      <View style={styles.demoBadge}>
        <Text style={styles.demoBadgeText}>MVP demo - thanh toán mô phỏng</Text>
      </View>

      <View style={styles.codeRow}>
        <Text style={styles.codeLabel}>
          Mã xác nhận: <Text style={styles.codeValue}>{qr.confirmationCode}</Text>
        </Text>
        <TouchableOpacity onPress={handleCopy}>
          <Text style={styles.copyLink}>{copied ? '✓ Đã sao chép' : 'Sao chép'}</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.qrBox, expired && styles.qrExpired]}>
        {imgError ? (
          <View style={styles.qrFallback}>
            <Text style={styles.qrFallbackEmoji}>🔗</Text>
            <Text style={styles.qrFallbackText}>
              Không tải được ảnh QR. Bạn vẫn có thể bấm “Giả lập thanh toán” bên dưới.
            </Text>
            <TouchableOpacity onPress={() => Linking.openURL(qr.qrDataUrl).catch(() => {})}>
              <Text style={styles.copyLink}>Mở mã QR trong trình duyệt</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Image
            source={{ uri: qr.qrDataUrl }}
            style={styles.qrImage}
            resizeMode="contain"
            onError={() => setImgError(true)}
          />
        )}
      </View>

      <Text style={[styles.amount, seconds < 120 && styles.amountUrgent]}>{formatVnd(qr.amount)}</Text>
      <Text style={styles.transferNote}>
        Nội dung CK: <Text style={styles.codeValue}>{transferContent}</Text>
      </Text>

      <View style={[styles.countdown, expired ? styles.countdownExpired : seconds < 120 && styles.countdownUrgent]}>
        <Text style={styles.countdownText}>
          {expired ? '⚠️ Mã QR đã hết hạn' : `⏳ Mã QR hết hạn sau ${mins}:${secs}`}
        </Text>
      </View>

      {!expired && (
        <View style={styles.howTo}>
          <Text style={styles.howToTitle}>Cách thanh toán:</Text>
          <Text style={styles.howToLine}>1. Mở app ngân hàng trên điện thoại khác (hoặc lưu QR)</Text>
          <Text style={styles.howToLine}>2. Chọn Quét mã QR và quét mã trên</Text>
          <Text style={styles.howToLine}>3. Nhập đúng nội dung: {transferContent}</Text>
        </View>
      )}

      {payError !== '' && <Text style={styles.serverError}>{payError}</Text>}

      {!expired && (
        <TouchableOpacity
          style={[styles.simulateButton, simulating && styles.submitDisabled]}
          onPress={handleSimulate}
          disabled={simulating}
        >
          {simulating ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.submitText}>✅ Giả lập thanh toán thành công</Text>
          )}
        </TouchableOpacity>
      )}
    </ScrollView>
  )
}

/* ── Thanh toán xong ── */

function PaidView({
  confirmationCode,
  emailSent,
  points,
}: {
  confirmationCode: string
  emailSent: boolean
  points: number
}) {
  return (
    <View style={[styles.screen, styles.paidContent]}>
      <Stack.Screen options={{ title: 'Hoàn tất' }} />
      <Text style={styles.paidEmoji}>🎉</Text>
      <Text style={styles.qrTitle}>Thanh toán thành công!</Text>
      <Text style={styles.codeLabel}>
        Mã xác nhận: <Text style={styles.codeValue}>{confirmationCode}</Text>
      </Text>

      {points > 0 && (
        <View style={styles.pointsBanner}>
          <Text style={styles.pointsText}>⭐ +{points} điểm thưởng!</Text>
          <Text style={styles.pointsSub}>
            Dùng được {formatVnd(points * 10_000)} giảm giá lần đặt tiếp theo
          </Text>
        </View>
      )}

      <View style={[styles.emailNotice, emailSent && styles.emailSent]}>
        <Text style={styles.emailText}>
          {emailSent
            ? '📧 Email xác nhận đã được gửi tới hộp thư của bạn'
            : '📧 Email xác nhận sẽ được gửi trong ít phút'}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.submitButton, styles.submitButtonWide]}
        onPress={() => router.back()}
      >
        <Text style={styles.submitText}>Về chat xem gợi ý lịch trình →</Text>
      </TouchableOpacity>
    </View>
  )
}

/* ── Sub-components ── */

function Field({
  label,
  error,
  style,
  children,
}: {
  label: string
  error?: string
  style?: object
  children: React.ReactNode
}) {
  return (
    <View style={[styles.field, style]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
      {error && <Text style={styles.fieldError}>{error}</Text>}
    </View>
  )
}

function Stepper({
  value,
  min,
  max,
  onChange,
}: {
  value: number
  min: number
  max: number
  onChange: (v: number) => void
}) {
  return (
    <View style={styles.stepper}>
      <TouchableOpacity
        style={[styles.stepperButton, value <= min && styles.stepperDisabled]}
        onPress={() => value > min && onChange(value - 1)}
      >
        <Text style={styles.stepperSign}>−</Text>
      </TouchableOpacity>
      <Text style={styles.stepperValue}>{value}</Text>
      <TouchableOpacity
        style={[styles.stepperButton, value >= max && styles.stepperDisabled]}
        onPress={() => value < max && onChange(value + 1)}
      >
        <Text style={styles.stepperSign}>+</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  formContent: {
    padding: 16,
    gap: 12,
  },
  roomSummary: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 4,
  },
  roomName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navy,
  },
  roomPrice: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  roomTotal: {
    fontWeight: '700',
    color: COLORS.gold,
  },
  field: {
    gap: 4,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  fieldError: {
    fontSize: 11,
    color: '#dc2626',
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textDark,
    minHeight: 42,
    justifyContent: 'center',
  },
  inputError: {
    borderColor: '#f87171',
  },
  textArea: {
    minHeight: 64,
    textAlignVertical: 'top',
  },
  dateText: {
    fontSize: 14,
    color: COLORS.textDark,
  },
  datePlaceholder: {
    color: COLORS.textMuted,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  rowItem: {
    flex: 1,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    overflow: 'hidden',
  },
  stepperButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperDisabled: {
    opacity: 0.3,
  },
  stepperSign: {
    fontSize: 20,
    color: COLORS.navy,
    fontWeight: '700',
  },
  stepperValue: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  serverError: {
    fontSize: 12,
    color: '#b91c1c',
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    padding: 10,
  },
  submitButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  submitDisabled: {
    opacity: 0.5,
  },
  submitText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  errorText: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  /* QR */
  qrContent: {
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  qrSuccessBadge: {
    fontSize: 36,
  },
  qrTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.navy,
  },
  demoBadge: {
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  demoBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400e',
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  codeLabel: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  codeValue: {
    fontWeight: '800',
    color: COLORS.textDark,
  },
  copyLink: {
    fontSize: 13,
    color: '#1d4ed8',
    fontWeight: '600',
  },
  qrBox: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    marginVertical: 8,
  },
  qrExpired: {
    opacity: 0.35,
    borderColor: '#fca5a5',
  },
  qrImage: {
    width: 220,
    height: 220,
  },
  qrFallback: {
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  qrFallbackEmoji: {
    fontSize: 32,
  },
  qrFallbackText: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  amount: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.navy,
  },
  amountUrgent: {
    color: '#dc2626',
  },
  transferNote: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  countdown: {
    backgroundColor: '#eff6ff',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 4,
  },
  countdownUrgent: {
    backgroundColor: '#fff7ed',
  },
  countdownExpired: {
    backgroundColor: '#fef2f2',
  },
  countdownText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  howTo: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 4,
    alignSelf: 'stretch',
    marginTop: 6,
  },
  howToTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  howToLine: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  simulateButton: {
    backgroundColor: '#059669',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    alignSelf: 'stretch',
    marginTop: 8,
  },
  /* Paid */
  paidContent: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  paidEmoji: {
    fontSize: 48,
  },
  pointsBanner: {
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    gap: 2,
    alignSelf: 'stretch',
    marginTop: 6,
  },
  pointsText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#92400e',
  },
  pointsSub: {
    fontSize: 12,
    color: '#b45309',
  },
  emailNotice: {
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 12,
    padding: 12,
    alignSelf: 'stretch',
  },
  emailSent: {
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
  },
  emailText: {
    fontSize: 13,
    color: COLORS.textDark,
    textAlign: 'center',
  },
  submitButtonWide: {
    alignSelf: 'stretch',
  },
})
