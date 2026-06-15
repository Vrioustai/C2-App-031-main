import Constants from 'expo-constants'
import { Platform } from 'react-native'

// Thứ tự ưu tiên:
// 1. EXPO_PUBLIC_API_URL (đặt trong .env hoặc khi chạy `npx expo start`)
// 2. Máy dev đang chạy Metro — lấy IP từ hostUri (device thật cùng mạng LAN)
// 3. Android emulator: 10.0.2.2 trỏ về localhost của máy host
// 4. localhost (iOS simulator / web)
function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL
  if (fromEnv) return fromEnv.replace(/\/$/, '')

  const hostUri = Constants.expoConfig?.hostUri
  if (hostUri) {
    const host = hostUri.split(':')[0]
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:8000`
    }
  }

  if (Platform.OS === 'android') return 'http://10.0.2.2:8000'
  return 'http://localhost:8000'
}

export const API_URL = resolveApiUrl()

export const COLORS = {
  navy: '#0a1f3d',
  navyLight: '#13315c',
  gold: '#c9a84c',
  background: '#f4f6fa',
  bubbleAi: '#ffffff',
  bubbleUser: '#0a1f3d',
  textDark: '#1f2937',
  textMuted: '#6b7280',
  border: '#e5e7eb',
  chipDoneBg: '#ecfdf5',
  chipDoneBorder: '#a7f3d0',
  chipDoneText: '#047857',
  chipActiveBg: '#eff6ff',
  chipActiveBorder: '#bfdbfe',
  chipActiveText: '#1d4ed8',
  scoreGreen: '#059669',
  scoreAmber: '#d97706',
} as const

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(amount) + 'đ'
}
