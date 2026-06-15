import { fetch } from 'expo/fetch'
import { API_URL } from './config'
import type { NewsArticle, Package, Promotion, Room } from './types'

export interface BookingPayload {
  session_id: string
  guest_name: string
  guest_phone: string
  guest_email: string
  room_id: string
  checkin: string // YYYY-MM-DD
  checkout: string // YYYY-MM-DD
  adults: number
  children: number
  total_price: number
  special_req?: string
}

export interface BookingResult {
  id: string
  guest_name: string
  room_id: string
  checkin: string
  checkout: string
  total_price: number
  status: string
  confirmation_code: string
}

export interface VietQRResult {
  qr_data_url: string
  booking_id: string
  amount: number
}

export interface ConfirmPaymentResult {
  booking_id: string
  status: string
  email_sent: boolean
  points_earned?: number
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    let detail = `HTTP ${res.status}`
    try {
      const data = await res.json()
      if (typeof data.detail === 'string') detail = data.detail
    } catch {
      // body không phải JSON — giữ detail mặc định
    }
    throw new Error(detail)
  }
  return (await res.json()) as T
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as T
}

export function fetchRooms(): Promise<Room[]> {
  return getJson<Room[]>('/rooms')
}

export function fetchPackages(): Promise<Package[]> {
  return getJson<Package[]>('/packages')
}

export function fetchPromotions(): Promise<Promotion[]> {
  return getJson<Promotion[]>('/promotions')
}

export async function fetchNews(params?: {
  category?: string
  limit?: number
  offset?: number
}): Promise<{ articles: NewsArticle[]; total: number }> {
  const q = new URLSearchParams()
  if (params?.category && params.category !== 'all') q.set('category', params.category)
  if (params?.limit) q.set('limit', String(params.limit))
  if (params?.offset) q.set('offset', String(params.offset))
  const qs = q.toString()
  return getJson(`/news${qs ? '?' + qs : ''}`)
}

export async function fetchRoom(roomId: string): Promise<Room> {
  const res = await fetch(`${API_URL}/rooms/${encodeURIComponent(roomId)}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as Room
}

export function createBooking(payload: BookingPayload): Promise<BookingResult> {
  return postJson<BookingResult>('/bookings', payload)
}

export function createVietQR(bookingId: string, amount: number): Promise<VietQRResult> {
  return postJson<VietQRResult>('/payment/vietqr', { booking_id: bookingId, amount })
}

export function confirmPayment(
  bookingId: string,
  confirmationCode: string,
  sessionId?: string
): Promise<ConfirmPaymentResult> {
  return postJson<ConfirmPaymentResult>(`/payment/confirm/${bookingId}`, {
    confirmation_code: confirmationCode,
    session_id: sessionId,
  })
}

/* ── Price alerts ── */

export interface PriceAlert {
  alert_id: string
  room_id: string
  room_name: string
  current_price: number
  target_price: number
  email: string
  created_at: string
  expires_at: string
}

export interface PriceAlertPayload {
  room_id: string
  room_name: string
  current_price: number
  target_price: number
  email: string
}

export function createPriceAlert(payload: PriceAlertPayload): Promise<PriceAlert> {
  return postJson<PriceAlert>('/price-alerts', payload)
}

export function fetchPriceAlerts(email: string): Promise<{ alerts: PriceAlert[]; count: number }> {
  return getJson(`/price-alerts?email=${encodeURIComponent(email.trim().toLowerCase())}`)
}

/* ── Remote push ── */

/** Đăng ký Expo push token với backend, gắn vào email theo dõi giá. Best-effort. */
export async function registerPushToken(
  token: string,
  email?: string,
  platform?: string
): Promise<void> {
  await postJson('/push/register', { token, email, platform })
}

export async function deletePriceAlert(alertId: string): Promise<void> {
  const res = await fetch(`${API_URL}/price-alerts/${encodeURIComponent(alertId)}`, {
    method: 'DELETE',
  })
  if (!res.ok) {
    let detail = `HTTP ${res.status}`
    try {
      const data = await res.json()
      if (typeof data.detail === 'string') detail = data.detail
    } catch {
      // body không phải JSON — giữ detail mặc định
    }
    throw new Error(detail)
  }
}
