import type { BookingFormData, BookingResult, VietQRResult, Room, Promotion, Package, Article, MeetingVenue, EventPackage } from './types'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

async function apiFetch<T>(path: string, init: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init.headers },
  })
  if (!res.ok) {
    const text = await res.text()
    // FastAPI trả {"detail": "..."} — parse để lấy message rõ ràng
    let message = text || `HTTP ${res.status}`
    try {
      const json = JSON.parse(text)
      if (json.detail) message = json.detail
    } catch { /* not JSON, use raw text */ }
    throw new Error(message)
  }
  return res.json() as Promise<T>
}

export function fetchRooms(): Promise<Room[]> {
  return apiFetch('/rooms', { method: 'GET' })
}

export function fetchMeetingVenues(): Promise<MeetingVenue[]> {
  return apiFetch('/meetings/venues', { method: 'GET' })
}

export function fetchEventPackages(): Promise<EventPackage[]> {
  return apiFetch('/meetings/packages', { method: 'GET' })
}

export function fetchNews(category?: string): Promise<{ total: number; articles: Article[] }> {
  const qs = category && category !== 'all' ? `?category=${category}` : ''
  return apiFetch(`/news${qs}`, { method: 'GET' })
}

export function fetchPromotions(): Promise<Promotion[]> {
  return apiFetch('/promotions', { method: 'GET' })
}

export function fetchPackages(): Promise<Package[]> {
  return apiFetch('/packages', { method: 'GET' })
}

export function createBooking(data: BookingFormData): Promise<BookingResult> {
  return apiFetch('/bookings', { method: 'POST', body: JSON.stringify(data) })
}

export function createVietQR(bookingId: string, amount: number): Promise<VietQRResult> {
  return apiFetch('/payment/vietqr', {
    method: 'POST',
    body: JSON.stringify({ booking_id: bookingId, amount }),
  })
}

export function confirmPayment(
  bookingId: string,
  confirmationCode: string,
  sessionId?: string | null,
): Promise<{ booking_id: string; status: string; email_sent: boolean; points_earned: number }> {
  return apiFetch(`/payment/confirm/${bookingId}`, {
    method: 'POST',
    body: JSON.stringify({ confirmation_code: confirmationCode, session_id: sessionId ?? null }),
  })
}
