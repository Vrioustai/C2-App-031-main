'use client'

import { useState, useEffect } from 'react'
import { formatVND } from '@/lib/utils'
import type { ComboResult, Room } from '@/lib/types'

interface ComboPanelProps {
  combo: ComboResult
  room: Room
  onBookCombo: (room: Room, specialReq: string) => void
  onBookRoomOnly: (room: Room) => void
}

export function ComboPanel({ combo, room, onBookCombo, onBookRoomOnly }: ComboPanelProps) {
  const [countdown, setCountdown] = useState('')

  // Countdown to end of today
  useEffect(() => {
    function tick() {
      const now = new Date()
      const endOfDay = new Date(now)
      endOfDay.setHours(23, 59, 59, 0)
      const diff = endOfDay.getTime() - now.getTime()
      const h = Math.floor(diff / 3_600_000)
      const m = Math.floor((diff % 3_600_000) / 60_000)
      const s = Math.floor((diff % 60_000) / 1_000)
      setCountdown(`${h}h ${m}m ${s}s`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  const comboSpecialReq = `[COMBO] Vé VinWonders / xe đưa đón / dịch vụ kèm theo đã chọn theo gói combo.`

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] tracking-[0.25em] uppercase text-[#c9a84c] font-bold mb-1">
            Gói Combo Thông Minh
          </p>
          <h2 className="text-xl font-bold text-[#0a1f3d] leading-tight">
            {combo.room_name}
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {combo.nights} đêm · {combo.adults} người lớn
            {combo.children > 0 ? ` · ${combo.children} trẻ em` : ''}
            {combo.city ? ` · ${combo.city}` : ''}
          </p>
        </div>
        {combo.savings > 0 && (
          <div className="shrink-0 text-center bg-green-50 border border-green-200 rounded-xl px-3 py-2">
            <p className="text-[10px] text-green-600 font-semibold uppercase tracking-wide">Tiết kiệm</p>
            <p className="text-lg font-bold text-green-700">{formatVND(combo.savings)}</p>
            <p className="text-[10px] text-green-500">(-{combo.savings_pct}%)</p>
          </div>
        )}
      </div>

      {/* Room line */}
      <div className="bg-[#0a1f3d]/5 rounded-xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🏨</span>
          <div>
            <p className="text-sm font-semibold text-gray-800 line-clamp-1">{combo.room_name}</p>
            <p className="text-xs text-gray-400">{combo.nights} đêm × {formatVND(combo.price_per_night)}/đêm</p>
          </div>
        </div>
        <p className="text-sm font-bold text-[#0a1f3d]">{formatVND(combo.room_subtotal)}</p>
      </div>

      {/* Add-ons */}
      {combo.addons.length > 0 && (
        <div className="border border-gray-200 rounded-xl overflow-hidden">
          <div className="bg-amber-50 px-4 py-2.5 flex items-center justify-between">
            <p className="text-xs font-bold text-amber-800 uppercase tracking-wide">
              Dịch vụ kèm theo (−20%)
            </p>
            <p className="text-xs text-amber-600">
              <span className="line-through text-gray-400">{formatVND(combo.retail_addons_total)}</span>
              {' → '}
              <span className="font-bold">{formatVND(combo.combo_addons_total)}</span>
            </p>
          </div>
          <ul className="divide-y divide-gray-100">
            {combo.addons.map((addon, i) => (
              <li key={i} className="flex items-center justify-between px-4 py-3 gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-emerald-500 font-bold flex-none">✓</span>
                  <p className="text-xs text-gray-700 leading-snug">{addon.name}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[10px] text-gray-400 line-through">{formatVND(addon.retail_subtotal)}</p>
                  <p className="text-xs font-semibold text-gray-800">{formatVND(addon.combo_subtotal)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Price summary */}
      <div className="bg-[#0a1f3d] text-white rounded-xl p-4 space-y-2">
        <div className="flex justify-between text-sm text-white/60">
          <span>Đặt lẻ từng dịch vụ</span>
          <span className="line-through">{formatVND(combo.original_total)}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="font-bold text-base">Giá combo</span>
          <span className="text-xl font-bold text-[#c9a84c]">{formatVND(combo.combo_total)}</span>
        </div>
        {combo.savings > 0 && (
          <div className="flex justify-between text-sm text-green-300">
            <span>Bạn tiết kiệm được</span>
            <span className="font-bold">−{formatVND(combo.savings)}</span>
          </div>
        )}
      </div>

      {/* Urgency countdown */}
      <div className="flex items-center justify-between bg-orange-50 border border-orange-200 rounded-xl px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">⏰</span>
          <p className="text-xs font-medium text-orange-800">Giá combo áp dụng hôm nay</p>
        </div>
        {countdown && (
          <p className="font-mono text-sm font-bold text-orange-700">{countdown}</p>
        )}
      </div>

      {/* CTAs */}
      <div className="grid grid-cols-1 gap-2.5">
        <button
          onClick={() => onBookCombo(room, comboSpecialReq)}
          className="w-full py-3 bg-[#c9a84c] hover:bg-[#b8943d] active:scale-95 text-white font-bold rounded-xl transition-all text-sm"
        >
          🎯 Đặt combo này — {formatVND(combo.combo_total)}
        </button>
        <button
          onClick={() => onBookRoomOnly(room)}
          className="w-full py-2.5 border border-gray-200 hover:border-gray-300 text-gray-600 text-sm rounded-xl transition-colors"
        >
          Chỉ đặt phòng — {formatVND(combo.room_subtotal)}
        </button>
      </div>

      <p className="text-[10px] text-gray-400 text-center">
        Giá combo chưa bao gồm thuế VAT. Dịch vụ thêm sẽ được xác nhận sau khi đặt phòng.
      </p>
    </div>
  )
}
