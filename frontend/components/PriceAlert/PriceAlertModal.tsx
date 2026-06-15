'use client'

import { useState } from 'react'
import { formatVND } from '@/lib/utils'

interface PriceAlertModalProps {
  roomId: string
  roomName: string
  currentPrice: number
  onClose: () => void
}

export function PriceAlertModal({ roomId, roomName, currentPrice, onClose }: PriceAlertModalProps) {
  const [email, setEmail]           = useState('')
  const [targetPrice, setTargetPrice] = useState(Math.floor(currentPrice * 0.9))
  const [status, setStatus]         = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg]     = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setStatus('loading')
    setErrorMsg('')
    try {
      const res = await fetch('/api/price-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room_id: roomId,
          room_name: roomName,
          current_price: currentPrice,
          target_price: targetPrice,
          email: email.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setErrorMsg(data.detail ?? 'Đã có lỗi xảy ra')
        setStatus('error')
      } else {
        setStatus('success')
      }
    } catch {
      setErrorMsg('Không thể kết nối server')
      setStatus('error')
    }
  }

  const discount = Math.round((1 - targetPrice / currentPrice) * 100)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
        >
          ✕
        </button>

        {status === 'success' ? (
          <div className="text-center py-4">
            <div className="text-4xl mb-3">🔔</div>
            <h3 className="font-bold text-gray-800 text-lg mb-2">Đã đăng ký thành công!</h3>
            <p className="text-sm text-gray-500">
              Chúng tôi sẽ gửi email đến <strong>{email}</strong> khi giá phòng{' '}
              <strong>{roomName}</strong> giảm xuống{' '}
              <strong className="text-primary-600">{formatVND(targetPrice)}</strong>/đêm
            </p>
            <button
              onClick={onClose}
              className="mt-5 w-full py-2.5 bg-primary-600 text-white text-sm font-semibold rounded-xl hover:bg-primary-700 transition-colors"
            >
              Đã hiểu
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-xl flex-none">
                🔔
              </div>
              <div>
                <h3 className="font-bold text-gray-800 text-sm">Theo dõi giá</h3>
                <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{roomName}</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">
                  Giá hiện tại
                </label>
                <p className="text-lg font-bold text-gray-800">{formatVND(currentPrice)}<span className="text-sm font-normal text-gray-400">/đêm</span></p>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">
                  Thông báo khi giá xuống còn
                  {discount > 0 && (
                    <span className="ml-1.5 text-green-600 font-semibold">(-{discount}%)</span>
                  )}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={targetPrice}
                    onChange={(e) => setTargetPrice(parseInt(e.target.value) || 0)}
                    min={1}
                    max={currentPrice - 1}
                    step={100000}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-semibold pr-14 focus:outline-none focus:ring-2 focus:ring-primary-300"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">VND</span>
                </div>
                <input
                  type="range"
                  min={Math.floor(currentPrice * 0.5)}
                  max={currentPrice - 100000}
                  step={100000}
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(parseInt(e.target.value))}
                  className="w-full mt-2 accent-primary-600"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-0.5">
                  <span>-50%</span>
                  <span>-10%</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">
                  Email nhận thông báo
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@example.com"
                  required
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                />
              </div>

              {status === 'error' && (
                <p className="text-xs text-red-500 bg-red-50 rounded-lg px-3 py-2">{errorMsg}</p>
              )}

              <button
                type="submit"
                disabled={status === 'loading' || !email.trim() || targetPrice <= 0}
                className="w-full py-2.5 bg-primary-600 text-white text-sm font-semibold rounded-xl hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {status === 'loading' ? 'Đang đăng ký...' : '🔔 Đăng ký theo dõi giá'}
              </button>
            </form>

            <p className="text-xs text-gray-400 text-center mt-3">
              Thông báo qua email khi giá giảm. Hủy bất cứ lúc nào.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
