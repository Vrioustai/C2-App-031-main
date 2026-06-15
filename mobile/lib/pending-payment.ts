import AsyncStorage from '@react-native-async-storage/async-storage'

const KEY = 'tripnest_pending_payment'

/**
 * Trạng thái phiên thanh toán VietQR. Tự chứa đủ dữ liệu để (a) hiển thị QR view,
 * (b) hoàn tất hành động sau thanh toán (notification + sentinel itinerary), và
 * (c) khôi phục khi app bị OS kill rồi mở lại — không phụ thuộc vào `room`/`form`.
 */
export interface QrState {
  qrDataUrl: string
  amount: number
  bookingId: string
  confirmationCode: string
  nights: number
  deadlineMs: number // hạn chót QR tuyệt đối (epoch ms) — sống sót qua background/kill
  // Dữ liệu cho bước sau thanh toán:
  roomName: string
  city: string
  checkin: string // YYYY-MM-DD
  adults: number
  children: number
}

export interface PendingPayment {
  qr: QrState
  sessionId: string
}

export async function savePendingPayment(p: PendingPayment): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(p))
  } catch {
    // persist là tiện ích resume — lỗi không được chặn flow thanh toán
  }
}

/** Trả về phiên đang chờ nếu còn hạn; tự xoá nếu đã hết hạn/hỏng. */
export async function loadPendingPayment(): Promise<PendingPayment | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY)
    if (!raw) return null
    const p = JSON.parse(raw) as PendingPayment
    if (!p?.qr?.deadlineMs || p.qr.deadlineMs <= Date.now()) {
      await clearPendingPayment()
      return null
    }
    return p
  } catch {
    return null
  }
}

export async function clearPendingPayment(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY)
  } catch {
    // bỏ qua
  }
}
