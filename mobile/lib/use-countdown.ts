import { useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

/**
 * Đếm ngược tới một hạn chót tuyệt đối (deadline), an toàn với background.
 *
 * Vì sao không đơn thuần `setInterval(s => s - 1)`: khi app vào background hoặc
 * khoá màn hình, JS timer bị OS tạm dừng/throttle → biến đếm bị trôi so với thời
 * gian thực. Hook này luôn tính `secondsLeft` từ wall-clock (`Date.now()`) so với
 * deadline cố định, và đồng bộ lại ngay khi app quay về foreground (`AppState`).
 *
 * Trả về số giây còn lại (>= 0). Một interval duy nhất, tự dọn khi unmount.
 *
 * @param ttlSeconds  thời lượng (giây) nếu deadline tự tính từ lúc mount
 * @param deadlineMs  (tuỳ chọn) hạn chót tuyệt đối có sẵn — dùng khi KHÔI PHỤC
 *                    một phiên đã lưu, để đếm tiếp đúng thời gian thực còn lại
 */
export function useCountdown(ttlSeconds: number, deadlineMs?: number): number {
  // Deadline cố định theo lần mount đầu — không tạo lại giữa các render.
  const deadlineRef = useRef(deadlineMs ?? Date.now() + ttlSeconds * 1000)
  const computeLeft = () => Math.max(0, Math.round((deadlineRef.current - Date.now()) / 1000))

  const [secondsLeft, setSecondsLeft] = useState(computeLeft)

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null

    const tick = () => {
      const left = computeLeft()
      setSecondsLeft(left)
      if (left <= 0 && interval) {
        clearInterval(interval)
        interval = null
      }
    }

    interval = setInterval(tick, 1000)
    // Quay lại foreground sau khi bị OS đóng băng timer → tính lại tức thì.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick()
    })
    tick() // đồng bộ ngay khi mount

    return () => {
      if (interval) clearInterval(interval)
      sub.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return secondsLeft
}
