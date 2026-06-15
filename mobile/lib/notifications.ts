import Constants from 'expo-constants'
import { Platform } from 'react-native'

// QUAN TRỌNG: KHÔNG import 'expo-notifications' ở top-level.
// Trong Expo Go (SDK 53+), module này throw ngay khi được evaluate (remote push
// đã bị gỡ) → làm sập cả _layout lúc mount. Vì thế ta lazy-`require` bên trong
// từng hàm và bọc try/catch: Expo Go chỉ no-op, còn dev/preview/prod build chạy đủ.

export const isExpoGo = Constants.executionEnvironment === 'storeClient'

type NM = typeof import('expo-notifications')
let _cached: NM | null | undefined

/** Lazy-load expo-notifications; trả null nếu môi trường không hỗ trợ.
 *  Trong Expo Go (SDK 53+) ngay cả `require` cũng throw (module remote đã bị gỡ),
 *  nên KHÔNG require ở đó — tránh log lỗi đỏ. Local + remote chỉ dùng được ở
 *  dev/preview/prod build. */
function load(): NM | null {
  if (_cached !== undefined) return _cached
  if (isExpoGo) {
    _cached = null
    return _cached
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    _cached = require('expo-notifications') as NM
  } catch {
    _cached = null
  }
  return _cached
}

let channelReady = false

async function ensureAndroidChannel(N: NM) {
  if (Platform.OS !== 'android' || channelReady) return
  await N.setNotificationChannelAsync('default', {
    name: 'TripNest',
    importance: N.AndroidImportance.DEFAULT,
  })
  channelReady = true
}

/** Cấu hình cách hiển thị notification. Gọi một lần khi app mount (từ _layout). */
export function initNotifications(): void {
  const N = load()
  if (!N) return
  try {
    N.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    })
  } catch {
    // môi trường không hỗ trợ — bỏ qua
  }
}

/**
 * Lắng nghe khi user chạm vào notification. Trả về hàm cleanup.
 * No-op trong Expo Go (response listener gọi vào module remote đã bị gỡ ở SDK 53+).
 */
export function addResponseListener(onPriceDrop: () => void): () => void {
  if (isExpoGo) return () => {}
  const N = load()
  if (!N) return () => {}
  try {
    const sub = N.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data
      if (data?.type === 'price_drop') onPriceDrop()
    })
    return () => sub.remove()
  } catch {
    return () => {}
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  const N = load()
  if (!N) return false
  try {
    const current = await N.getPermissionsAsync()
    if (current.granted) return true
    const requested = await N.requestPermissionsAsync()
    return requested.granted
  } catch {
    return false
  }
}

function resolveProjectId(): string | undefined {
  return (
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId
  )
}

/**
 * Lấy Expo push token cho thiết bị này (remote push).
 * Trả về null nếu: chạy trong Expo Go (SDK 53+ không hỗ trợ), chưa có
 * projectId (chưa `eas init`), chạy simulator, hoặc user từ chối quyền.
 * Không bao giờ throw — remote push là kênh phụ.
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (isExpoGo) return null // remote bị gỡ khỏi Expo Go — không lấy được token
  const N = load()
  if (!N) return null
  try {
    if (!(await ensureNotificationPermission())) return null
    await ensureAndroidChannel(N)

    const projectId = resolveProjectId()
    if (!projectId) return null // dev build chưa `eas init` — bỏ qua remote

    const { data } = await N.getExpoPushTokenAsync({ projectId })
    return data
  } catch {
    return null
  }
}

/** Hiện notification ngay lập tức (vd: xác nhận đăng ký theo dõi giá). */
export async function notifyNow(title: string, body: string): Promise<void> {
  const N = load()
  if (!N) return
  try {
    if (!(await ensureNotificationPermission())) return
    await ensureAndroidChannel(N)
    await N.scheduleNotificationAsync({
      content: { title, body },
      trigger: null, // null = bắn ngay
    })
  } catch {
    // Notification là tính năng phụ — không chặn flow chính nếu lỗi
  }
}

/**
 * Nhắc check-in lúc 08:00 một ngày trước ngày nhận phòng.
 * Bỏ qua nếu thời điểm nhắc đã qua (đặt phòng sát ngày).
 */
export async function scheduleCheckinReminder(roomName: string, checkinIso: string): Promise<void> {
  const N = load()
  if (!N) return
  try {
    if (!(await ensureNotificationPermission())) return
    await ensureAndroidChannel(N)
    const remindAt = new Date(`${checkinIso}T08:00:00`)
    if (Number.isNaN(remindAt.getTime())) return // checkinIso rỗng/sai định dạng
    remindAt.setDate(remindAt.getDate() - 1)
    if (remindAt.getTime() <= Date.now()) return
    await N.scheduleNotificationAsync({
      content: {
        title: '🏨 Sắp đến ngày nhận phòng!',
        body: `Ngày mai bạn check-in ${roomName}. Nhớ mang giấy tờ tùy thân nhé.`,
      },
      trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: remindAt },
    })
  } catch {
    // Bỏ qua — reminder là tiện ích bổ sung
  }
}
