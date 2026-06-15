'use client'

import { useState } from 'react'

const DESTINATIONS = ['Đà Nẵng', 'Hội An', 'Phú Quốc', 'Nha Trang', 'Đà Lạt', 'Vũng Tàu']

export function SearchSection() {
  const today = new Date().toISOString().split('T')[0]
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0]

  const [destination, setDestination] = useState('Đà Nẵng')
  const [checkin, setCheckin] = useState('')
  const [checkout, setCheckout] = useState('')
  const [adults, setAdults] = useState(2)
  const [children, setChildren] = useState(0)
  const [guestOpen, setGuestOpen] = useState(false)

  const guestLabel = `${adults} người lớn${children > 0 ? `, ${children} trẻ em` : ''}`

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    const parts: string[] = [`Tôi muốn đặt phòng ở ${destination}`]
    if (checkin) parts.push(`check-in ${checkin.split('-').reverse().join('/')}`)
    if (checkout) parts.push(`check-out ${checkout.split('-').reverse().join('/')}`)
    parts.push(`${adults} người lớn${children > 0 ? ` và ${children} trẻ em` : ''}`)
    window.dispatchEvent(new CustomEvent('tripnest:openchat', { detail: { msg: parts.join(', ') } }))
  }

  return (
    <section className="relative z-20 -mt-10 sm:-mt-12 pb-2">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="bg-white rounded-2xl shadow-2xl ring-1 ring-black/5 px-4 sm:px-6 py-4">

        {/* Title nhỏ */}
        <p className="text-[11px] font-semibold text-gray-400 tracking-widest uppercase mb-2.5 text-center sm:text-left">
          Tìm phòng phù hợp
        </p>

        <form onSubmit={handleSearch}>
          {/* Booking bar — một hàng trên desktop */}
          <div className="flex flex-col sm:flex-row rounded-xl border border-gray-200 overflow-visible shadow-sm">

            {/* Điểm đến */}
            <div className="flex-1 flex flex-col px-3.5 py-2 border-b sm:border-b-0 sm:border-r border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer">
              <span className="text-[10px] font-bold tracking-widest text-gray-400 uppercase mb-1">
                Điểm đến
              </span>
              <select
                value={destination}
                onChange={e => setDestination(e.target.value)}
                className="bg-transparent text-gray-900 font-semibold text-sm focus:outline-none cursor-pointer appearance-none"
              >
                {DESTINATIONS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>

            {/* Check-in */}
            <div className="flex-1 flex flex-col px-3.5 py-2 border-b sm:border-b-0 sm:border-r border-gray-200 hover:bg-gray-50 transition-colors">
              <span className="text-[10px] font-bold tracking-widest text-gray-400 uppercase mb-1">
                Ngày nhận phòng
              </span>
              <input
                type="date"
                value={checkin}
                min={today}
                placeholder="Chọn ngày"
                onChange={e => {
                  setCheckin(e.target.value)
                  if (checkout && e.target.value >= checkout) setCheckout('')
                }}
                className="bg-transparent text-gray-900 font-semibold text-sm focus:outline-none"
              />
            </div>

            {/* Check-out */}
            <div className="flex-1 flex flex-col px-3.5 py-2 border-b sm:border-b-0 sm:border-r border-gray-200 hover:bg-gray-50 transition-colors">
              <span className="text-[10px] font-bold tracking-widest text-gray-400 uppercase mb-1">
                Ngày trả phòng
              </span>
              <input
                type="date"
                value={checkout}
                min={checkin || tomorrow}
                placeholder="Chọn ngày"
                onChange={e => setCheckout(e.target.value)}
                className="bg-transparent text-gray-900 font-semibold text-sm focus:outline-none"
              />
            </div>

            {/* Số khách — dropdown tuỳ chỉnh */}
            <div className="flex-1 relative border-b sm:border-b-0 sm:border-r border-gray-200">
              <button
                type="button"
                onClick={() => setGuestOpen(v => !v)}
                className="w-full h-full flex flex-col px-3.5 py-2 hover:bg-gray-50 transition-colors text-left"
              >
                <span className="text-[10px] font-bold tracking-widest text-gray-400 uppercase mb-1">
                  Số khách
                </span>
                <span className="text-gray-900 font-semibold text-sm">{guestLabel}</span>
              </button>

              {/* Guest dropdown */}
              {guestOpen && (
                <div className="absolute top-full left-0 sm:left-auto sm:right-0 mt-2 w-64 bg-white border border-gray-200 rounded-2xl shadow-xl z-30 p-4">
                  {/* Adults */}
                  <div className="flex items-center justify-between py-3 border-b border-gray-100">
                    <div>
                      <p className="text-sm font-semibold text-gray-800">Người lớn</p>
                      <p className="text-xs text-gray-400">Từ 13 tuổi trở lên</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setAdults(v => Math.max(1, v - 1))}
                        className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 text-gray-600 font-bold"
                      >−</button>
                      <span className="w-4 text-center font-semibold text-gray-900">{adults}</span>
                      <button
                        type="button"
                        onClick={() => setAdults(v => Math.min(6, v + 1))}
                        className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 text-gray-600 font-bold"
                      >+</button>
                    </div>
                  </div>
                  {/* Children */}
                  <div className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-800">Trẻ em</p>
                      <p className="text-xs text-gray-400">Từ 0 – 12 tuổi</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setChildren(v => Math.max(0, v - 1))}
                        className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 text-gray-600 font-bold"
                      >−</button>
                      <span className="w-4 text-center font-semibold text-gray-900">{children}</span>
                      <button
                        type="button"
                        onClick={() => setChildren(v => Math.min(4, v + 1))}
                        className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 text-gray-600 font-bold"
                      >+</button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGuestOpen(false)}
                    className="w-full mt-2 py-2 bg-primary-600 text-white text-sm font-semibold rounded-xl hover:bg-primary-700 transition-colors"
                  >
                    Xác nhận
                  </button>
                </div>
              )}
            </div>

            {/* Search button */}
            <button
              type="submit"
              className="flex items-center justify-center gap-2 px-6 py-3 sm:py-0 bg-primary-600 hover:bg-primary-700 active:scale-[0.98] text-white font-bold text-sm transition-all sm:rounded-none rounded-b-xl sm:rounded-r-xl"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                  d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
              </svg>
              <span>Tìm phòng</span>
            </button>
          </div>
        </form>

        {/* Quick links */}
        <div className="flex flex-wrap gap-1.5 mt-3 justify-center sm:justify-start">
          {['Cặp đôi lãng mạn', 'Gia đình có trẻ em', 'Honeymoon', 'Phòng view biển'].map(tag => (
            <button
              key={tag}
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('tripnest:openchat', { detail: { msg: `Tôi cần tư vấn phòng cho ${tag.toLowerCase()}` } }))}
              className="text-xs text-gray-500 hover:text-primary-600 hover:bg-primary-50 border border-gray-200 rounded-full px-3 py-1.5 transition-colors"
            >
              {tag}
            </button>
          ))}
        </div>
        </div>
      </div>
    </section>
  )
}
