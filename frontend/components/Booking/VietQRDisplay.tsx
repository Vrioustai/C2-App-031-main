'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { formatVND } from '@/lib/utils'
import { confirmPayment } from '@/lib/api'

interface VietQRDisplayProps {
  qrDataUrl: string
  amount: number
  bookingId: string          // UUID — dùng cho API call
  confirmationCode: string   // display (TN5C65C3)
  city: string
  nights: number
  adults: number
  children: number
  sessionId?: string | null
  onNewSearch?: () => void
  onPaymentSuccess?: (city: string, nights: number, adults: number, children: number) => void
}

const QR_TTL = 15 * 60 // 15 phút tính bằng giây

export function VietQRDisplay({ qrDataUrl, amount, bookingId, confirmationCode, city, nights, adults, children, sessionId, onNewSearch, onPaymentSuccess }: VietQRDisplayProps) {
  const [seconds, setSeconds] = useState(QR_TTL)
  const [copied, setCopied] = useState(false)
  const [simulating, setSimulating] = useState(false)
  const [paid, setPaid] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [pointsEarned, setPointsEarned] = useState(0)

  useEffect(() => {
    if (seconds <= 0) return
    const t = setInterval(() => setSeconds((s) => s - 1), 1000)
    return () => clearInterval(t)
  }, [seconds])

  function formatTime(s: number) {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(`TRIPNEST ${confirmationCode}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const [payError, setPayError] = useState('')

  async function handleSimulatePayment() {
    setSimulating(true)
    setPayError('')
    try {
      const result = await confirmPayment(bookingId, confirmationCode, sessionId)
      setPaid(true)
      setEmailSent(result.email_sent)
      setPointsEarned(result.points_earned ?? 0)
      onPaymentSuccess?.(city, nights, adults, children)
    } catch (err: unknown) {
      setPayError(err instanceof Error ? err.message : 'Xác nhận thất bại, vui lòng thử lại')
    } finally {
      setSimulating(false)
    }
  }

  const expired = seconds <= 0
  const urgentColor = seconds < 120 ? 'text-red-600' : 'text-primary-700'

  if (paid) {
    return (
      <div className="text-center max-w-sm mx-auto py-6">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
          <span className="text-3xl">🎉</span>
        </div>
        <h2 className="text-lg font-bold text-gray-800 mb-2">Thanh toán thành công!</h2>
        <p className="text-sm text-gray-500 mb-4">
          Mã xác nhận: <span className="font-mono font-bold text-gray-700">{confirmationCode}</span>
        </p>

        {/* Loyalty points banner */}
        {pointsEarned > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4 flex items-center gap-3">
            <span className="text-2xl flex-none">⭐</span>
            <div className="text-left">
              <p className="text-sm font-bold text-amber-800">+{pointsEarned} điểm thưởng!</p>
              <p className="text-xs text-amber-600">Dùng được {formatVND(pointsEarned * 10_000)} giảm giá lần đặt tiếp theo</p>
            </div>
          </div>
        )}

        {emailSent ? (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-800 mb-5">
            📧 Email xác nhận đã được gửi tới hộp thư của bạn
          </div>
        ) : (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800 mb-5">
            📧 Email sẽ được gửi sau khi cấu hình <span className="font-mono">RESEND_API_KEY</span>
          </div>
        )}
        {onNewSearch && (
          <button
            onClick={onNewSearch}
            className="w-full py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors"
          >
            Tìm phòng khác
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="text-center max-w-sm mx-auto">
      {/* Success badge */}
      <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
        <span className="text-2xl">✅</span>
      </div>
      <h2 className="text-base font-semibold text-gray-800 mb-0.5">Đặt phòng thành công!</h2>

      {/* Confirmation code + copy */}
      <div className="flex items-center justify-center gap-2 mb-4">
        <p className="text-xs text-gray-500">
          Mã xác nhận: <span className="font-mono font-bold text-gray-700">{confirmationCode}</span>
        </p>
        <button
          onClick={handleCopy}
          className="text-xs text-primary-600 hover:text-primary-800 transition-colors"
          title="Sao chép nội dung CK"
        >
          {copied ? '✓ Đã sao chép' : 'Sao chép'}
        </button>
      </div>

      {/* QR */}
      <div className={`bg-white border-2 rounded-xl p-4 inline-block mb-3 transition-colors ${expired ? 'border-red-300 opacity-40' : 'border-gray-200'}`}>
        <Image src={qrDataUrl} alt="VietQR thanh toán" width={200} height={200} className="mx-auto" unoptimized />
      </div>

      {/* Amount */}
      <p className={`text-2xl font-bold mb-0.5 ${urgentColor}`}>{formatVND(amount)}</p>

      {/* Nội dung CK */}
      <p className="text-xs text-gray-500 mb-3">
        Nội dung: <span className="font-mono font-medium">TRIPNEST {confirmationCode}</span>
      </p>

      {/* Countdown */}
      <div className={`rounded-lg px-4 py-2.5 mb-4 flex items-center justify-between text-sm ${expired ? 'bg-red-50 text-red-700' : seconds < 120 ? 'bg-orange-50 text-orange-700' : 'bg-blue-50 text-blue-700'}`}>
        <span>{expired ? '⚠️ Mã QR đã hết hạn' : '⏳ Mã QR hết hạn sau'}</span>
        {!expired && <span className="font-mono font-bold text-base">{formatTime(seconds)}</span>}
      </div>

      {/* How to pay */}
      {!expired && (
        <div className="bg-gray-50 rounded-lg p-3 text-left text-xs text-gray-700 space-y-1 mb-4">
          <p className="font-medium text-gray-800 mb-1.5">Cách thanh toán:</p>
          <p>1. Mở app ngân hàng trên điện thoại</p>
          <p>2. Chọn <strong>Quét mã QR</strong></p>
          <p>3. Quét mã trên và xác nhận thanh toán</p>
          <p>4. Nhập đúng nội dung: <span className="font-mono">TRIPNEST {confirmationCode}</span></p>
        </div>
      )}

      {/* Email notice */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-800 mb-5">
        📧 Chúng tôi sẽ gửi email xác nhận trong vòng <strong>15 phút</strong> sau khi nhận được thanh toán
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800 text-left mb-3">
        <p className="font-semibold text-blue-900">MVP demo mode</p>
        <p>Thanh toán đang được mô phỏng để demo luồng đặt phòng; hệ thống chưa xác minh giao dịch ngân hàng thật.</p>
      </div>

      {/* Simulate payment button */}
      {!expired && (
        <>
          {payError && (
            <p className="text-red-600 text-xs bg-red-50 rounded-lg px-3 py-2 mb-2">{payError}</p>
          )}
          <button
            onClick={handleSimulatePayment}
            disabled={simulating}
            className="w-full py-2.5 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 disabled:opacity-60 transition-colors mb-3"
          >
            {simulating ? '⏳ Đang xử lý...' : '✅ Xác nhận thanh toán mô phỏng'}
          </button>
        </>
      )}

      {/* Action buttons */}
      <div className="flex gap-2">
        <button
          onClick={() => window.print()}
          className="flex-1 py-2 border border-gray-200 text-gray-600 text-xs font-medium rounded-lg hover:bg-gray-50 transition-colors"
        >
          🖨️ In xác nhận
        </button>
        {onNewSearch && (
          <button
            onClick={onNewSearch}
            className="flex-1 py-2 bg-primary-600 text-white text-xs font-medium rounded-lg hover:bg-primary-700 transition-colors"
          >
            Tìm phòng khác
          </button>
        )}
      </div>
    </div>
  )
}
