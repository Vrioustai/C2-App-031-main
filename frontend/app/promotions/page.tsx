'use client'

import { useState, useMemo } from 'react'
import { Navbar } from '@/components/Home/Navbar'
import { Footer } from '@/components/Home/Footer'

// ─── Data ─────────────────────────────────────────────────────────────────────
const PF = '/Ưu đãi & Khuyến mãi _ Vinpearl official website_files/'

interface PromoItem {
  img: string
  location: string[]
  title: string
  expire: string
  tag: string
}

const FEATURED = {
  big: {
    img: PF + 'banner-ocean-symphony-thumb_1768667507.jpg.webp',
    title: 'Độc quyền combo Ocean Symphony — Trọn vị tinh hoa, thăng hoa kỳ nghỉ',
    expire: '17/01 - 31/12/2026',
    q: 'Tôi muốn đặt combo Ocean Symphony Nha Trang',
  },
  small: [
    {
      img: PF + 'thumb.png',
      title: '"Hè Sánh Vibes" — Deal hè siêu hời tại TripNest Phú Quốc',
    },
    {
      img: PF + 'Ảnh màn hình 2026-03-28 lúc 11_1774671046.png',
      title: '"Hè Sánh Vibes" tại TripNest Nha Trang — Sánh vai nghỉ dưỡng, tận hưởng hè vui',
    },
  ],
}

const ALL_PROMOS: PromoItem[] = [
  {
    img: PF + 'hon tam resort_1778297526.jpg.webp',
    location: ['Nha Trang'],
    title: 'Pure Balance Retreat – Tái tạo năng lượng giữa thiên đường đảo Hòn Tằm',
    expire: '08/05 - 31/08/2026',
    tag: 'nha-trang',
  },
  {
    img: PF + 'Vinpearl Hạ Long.jpeg.webp',
    location: ['Hạ Long'],
    title: 'Ưu đãi hè không thể bỏ lỡ tại TripNest Resort & Spa Hạ Long',
    expire: '25/04 - 31/12/2026',
    tag: 'ha-long',
  },
  {
    img: PF + 'Ảnh màn hình 2026-03-28 lúc 11_1774671046.png',
    location: ['Nha Trang'],
    title: '"Hè Sánh Vibes" tại TripNest Nha Trang – Sánh vai nghỉ dưỡng, tận hưởng hè vui',
    expire: '27/03 - 30/11/2026',
    tag: 'nha-trang',
  },
  {
    img: PF + 'thumb.png',
    location: ['Phú Quốc'],
    title: '"Hè Sánh Vibes" — Deal hè siêu hời tại TripNest Phú Quốc',
    expire: '27/03 - 30/11/2026',
    tag: 'phu-quoc',
  },
  {
    img: PF + 'Ảnh màn hình 2026-03-28 lúc 10_1774670129.png.webp',
    location: ['Phú Quốc', 'Nha Trang', 'Hội An'],
    title: 'Thanh toán VietQR – Nhận hàng loạt ưu đãi khi đặt phòng TripNest',
    expire: '26/03 - 31/12/2026',
    tag: 'other',
  },
  {
    img: PF + 'Ảnh màn hình 2025-02-17 lúc 10_1739763121.jpg.webp',
    location: ['Hội An'],
    title: 'Tận hưởng kỳ nghỉ tại TripNest Resort & Golf Nam Hội An với ưu đãi HOT',
    expire: '01/01 - 31/12/2026',
    tag: 'hoi-an',
  },
  {
    img: PF + 'resize 1920x492_1775190722.jpg',
    location: ['Hải Phòng'],
    title: 'Chơi golf thả ga, ưu đãi tới 50% tại TripNest Golf',
    expire: '08/03 - 31/12/2026',
    tag: 'other',
  },
  {
    img: PF + 'banner-ocean-symphony-thumb_1768667507(1).jpg.webp',
    location: ['Nha Trang'],
    title: 'Độc quyền combo Ocean Symphony — Trọn vị tinh hoa, thăng hoa kỳ nghỉ',
    expire: '17/01 - 31/12/2026',
    tag: 'nha-trang',
  },
  {
    img: PF + 'thumb Wonder Stay_1769161595.jpg.webp',
    location: ['Nha Trang'],
    title: 'Wonder Stay: Combo trọn gói nghỉ dưỡng, vui chơi giá hời nhất năm',
    expire: '05/01 - 31/12/2026',
    tag: 'nha-trang',
  },
  {
    img: PF + 'uu-dai-vinclub-vinwonders-thumb_1768626599.jpg.webp',
    location: ['Phú Quốc', 'Nha Trang'],
    title: 'TripNest Club × Ưu đãi — Tích điểm không giới hạn, đặc quyền bất tận',
    expire: '01/01 - 31/12/2026',
    tag: 'other',
  },
  {
    img: PF + 'spa-retreat-package-banner_1685706136.jpg.webp',
    location: ['Nha Trang'],
    title: 'Spa Retreat Package — Trọn gói thư giãn, đẳng cấp 5 sao',
    expire: '01/01 - 31/12/2026',
    tag: 'nha-trang',
  },
  {
    img: PF + 'be-boi-vinpearl-wonderworld-phu-quoc_1729878282_1742371952.jpg.webp',
    location: ['Phú Quốc'],
    title: 'Wonderworld Phú Quốc — Kỳ nghỉ trọn gói hồ bơi & công viên nước',
    expire: '01/06 - 30/11/2026',
    tag: 'phu-quoc',
  },
]

const FILTERS = [
  { label: 'Tất cả',            tag: '' },
  { label: 'Phú Quốc',         tag: 'phu-quoc' },
  { label: 'Nha Trang',        tag: 'nha-trang' },
  { label: 'Đà Nẵng - Hội An', tag: 'hoi-an' },
  { label: 'Hạ Long',          tag: 'ha-long' },
  { label: 'Bắc Ninh',         tag: 'bac-ninh' },
  { label: 'Nghệ An',          tag: 'nghe-an' },
  { label: 'Hà Tĩnh',          tag: 'ha-tinh' },
  { label: 'Khác',             tag: 'other' },
]

// ─── Banner (img tag + overlay, đúng như HTML gốc) ────────────────────────────
function PromoBanner({
  search, onSearch, onSubmit,
}: {
  search: string
  onSearch: (v: string) => void
  onSubmit: () => void
}) {
  return (
    <div className="banner relative overflow-hidden">
      {/* Desktop image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={PF + 'uu-dai-khuyen-mai_1684378388.jpg.webp'}
        alt="Ưu đãi Khuyến mãi"
        width={1440}
        height={380}
        className="hidden sm:block w-full object-cover"
        style={{ maxHeight: 380 }}
      />
      {/* Mobile image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={PF + 'uu-dai-khuyen-mai_1684378466.jpg.webp'}
        alt="Ưu đãi Khuyến mãi"
        width={414}
        height={200}
        className="sm:hidden w-full object-cover"
        style={{ maxHeight: 200 }}
      />

      {/* Overlay content */}
      <div className="absolute inset-0 bg-black/35 flex items-center">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 w-full">
          {/* Top padding for navbar */}
          <div className="pt-16 sm:pt-20" />
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 leading-tight">
            Ưu đãi Khuyến mãi
          </h2>
          <p className="text-white/80 text-sm mb-5">
            Cập nhật những ưu đãi mới nhất, hot nhất tại hệ thống TripNest toàn quốc
          </p>

          {/* Search bar — đúng như Vinpearl */}
          <div className="flex max-w-lg">
            <input
              type="text"
              placeholder="Nhập điểm đến hoặc tên ưu đãi"
              value={search}
              onChange={e => onSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && onSubmit()}
              className="flex-1 px-4 py-3 text-sm text-gray-800 bg-white outline-none placeholder:text-gray-400"
            />
            <button
              onClick={onSubmit}
              className="px-5 py-3 bg-primary-700 hover:bg-primary-800 text-white text-sm font-bold transition-colors whitespace-nowrap"
            >
              Tìm kiếm
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Featured highlight block ──────────────────────────────────────────────────
function HighlightBlock() {
  return (
    <div className="hightlight-block bg-white py-8">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <h2 className="text-xl font-bold text-gray-900 mb-5">Ưu đãi nổi bật</h2>

        <div className="flex flex-col md:flex-row gap-4">
          {/* Big node — left 2/3 */}
          <div
            className="md:w-2/3 cursor-pointer group"
            onClick={() => window.dispatchEvent(new CustomEvent('tripnest:openchat', { detail: { msg: FEATURED.big.q } }))}
          >
            <div className="overflow-hidden aspect-[752/468] w-full bg-gray-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={FEATURED.big.img}
                alt={FEATURED.big.title}
                width={752} height={468}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="node-wrapper pt-3">
              <h4 className="text-base font-bold text-gray-900 line-clamp-2 group-hover:text-primary-700 transition-colors mb-1 leading-snug">
                {FEATURED.big.title}
              </h4>
              <p className="text-xs text-gray-400 mb-2">Hạn áp dụng: {FEATURED.big.expire}</p>
              <span className="text-xs text-primary-700 font-semibold hover:underline">Xem thêm →</span>
            </div>
          </div>

          {/* Small nodes — right 1/3 stacked */}
          <div className="md:w-1/3 flex flex-row md:flex-col gap-4">
            {FEATURED.small.map((s, i) => (
              <div
                key={i}
                className="cursor-pointer group flex-1"
                onClick={() => window.dispatchEvent(new CustomEvent('tripnest:openchat', { detail: { msg: `Tôi muốn biết ưu đãi: ${s.title}` } }))}
              >
                <div className="overflow-hidden aspect-[358/223] w-full bg-gray-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={s.img}
                    alt={s.title}
                    width={358} height={223}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <p className="pt-2 text-xs font-semibold text-gray-800 line-clamp-3 group-hover:text-primary-700 transition-colors leading-snug">
                  {s.title}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Promo card ────────────────────────────────────────────────────────────────
function PromoCard({ item }: { item: PromoItem }) {
  return (
    <div
      className="new-promo-teaser cursor-pointer group"
      onClick={() => window.dispatchEvent(new CustomEvent('tripnest:openchat', { detail: { msg: `Tôi muốn biết ưu đãi: ${item.title}` } }))}
    >
      {/* Image 365×240 */}
      <div className="overflow-hidden aspect-[365/240] w-full bg-gray-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.img}
          alt={item.title}
          loading="lazy"
          width={365} height={240}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
      </div>

      <div className="info-wrapper pt-3">
        {/* Location */}
        <div className="location flex flex-wrap gap-x-2 mb-1.5">
          {item.location.map(loc => (
            <span key={loc} className="text-[11px] text-primary-700 font-medium flex items-center gap-0.5">
              <svg className="w-3 h-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              {loc}
            </span>
          ))}
        </div>

        {/* Title — 3 lines clamp */}
        <h3 className="title text-sm font-bold text-gray-900 leading-snug mb-2 line-clamp-3 group-hover:text-primary-700 transition-colors">
          {item.title}
        </h3>

        {/* Expire */}
        <div className="expire-date text-xs text-gray-400 flex items-center gap-1">
          <svg className="w-3 h-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          Hạn áp dụng: {item.expire}
        </div>
      </div>
    </div>
  )
}

// ─── Page ──────────────────────────────────────────────────────────────────────
export default function PromotionsPage() {
  const [search, setSearch]       = useState('')
  const [activeFilter, setFilter] = useState('')

  const filtered = useMemo(() => {
    let list = ALL_PROMOS
    if (activeFilter) list = list.filter(p => p.tag === activeFilter)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.location.some(l => l.toLowerCase().includes(q))
      )
    }
    return list
  }, [activeFilter, search])

  function handleSearchSubmit() {
    if (search.trim()) {
      window.dispatchEvent(new CustomEvent('tripnest:openchat', { detail: { msg: `Tìm ưu đãi tại: ${search}` } }))
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Banner — img tag with overlay, đúng cấu trúc Vinpearl */}
      <PromoBanner
        search={search}
        onSearch={v => { setSearch(v); setFilter('') }}
        onSubmit={handleSearchSubmit}
      />

      {/* Highlight block — "Ưu đãi nổi bật" */}
      <HighlightBlock />

      {/* Promotion list */}
      <div className="promotion-list-wrapper bg-gray-50 py-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <h2 className="text-xl font-bold text-gray-900 mb-5">Ưu đãi theo điểm đến</h2>

          {/* Filter tabs */}
          <div className="filter-wrapper flex flex-wrap gap-2 mb-8">
            {FILTERS.map(f => (
              <button
                key={f.tag}
                onClick={() => { setFilter(f.tag); setSearch('') }}
                className={`text-sm px-4 py-2 border font-medium transition-colors ${
                  activeFilter === f.tag && !search
                    ? 'bg-primary-700 text-white border-primary-700'
                    : 'bg-white text-gray-600 border-gray-300 hover:border-primary-500 hover:text-primary-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Search active indicator */}
          {search && (
            <div className="mb-4 flex items-center gap-2 text-sm text-gray-600">
              <span>Kết quả cho: <strong>"{search}"</strong> ({filtered.length} ưu đãi)</span>
              <button
                onClick={() => setSearch('')}
                className="text-xs text-primary-600 font-semibold hover:underline"
              >
                × Xoá
              </button>
            </div>
          )}

          {/* 3-column grid */}
          {filtered.length > 0 ? (
            <div className="promotion-list grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((item, i) => <PromoCard key={i} item={item} />)}
            </div>
          ) : (
            <div className="text-center py-16 text-gray-400">
              <p className="text-4xl mb-3">🎫</p>
              <p className="text-sm">Không tìm thấy ưu đãi phù hợp</p>
              <button
                onClick={() => { setFilter(''); setSearch('') }}
                className="mt-4 text-xs text-primary-600 font-semibold hover:underline"
              >
                Xem tất cả ưu đãi
              </button>
            </div>
          )}
        </div>
      </div>

      {/* AI CTA */}
      <div className="py-14 bg-gradient-to-br from-primary-900 to-primary-600">
        <div className="max-w-[560px] mx-auto px-4 text-center text-white">
          <p className="text-xs font-bold tracking-widest uppercase text-white/60 mb-3">TripNest AI</p>
          <h2 className="text-2xl font-bold mb-3">Muốn biết ưu đãi nào phù hợp nhất?</h2>
          <p className="text-white/75 text-sm mb-6 leading-relaxed">
            Chat với AI để nhận gợi ý ưu đãi cá nhân hóa theo ngày đi, điểm đến và số người
          </p>
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('tripnest:openchat', { detail: { msg: 'Gợi ý ưu đãi phù hợp nhất với tôi' } }))}
            className="inline-block bg-white text-primary-800 font-bold text-sm px-8 py-3 hover:bg-primary-50 transition-colors"
          >
            Chat với AI ngay
          </button>
        </div>
      </div>

      <Footer />
    </div>
  )
}
