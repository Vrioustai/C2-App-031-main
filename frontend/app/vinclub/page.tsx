'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Navbar } from '@/components/Home/Navbar'
import { Footer } from '@/components/Home/Footer'
import { cn } from '@/lib/utils'

const SUB_NAV = [
  { label: 'Tổng quan',              href: '/vinclub' },
  { label: 'Quyền lợi',             href: '/vinclub/quyen-loi' },
  { label: 'Hệ thống áp dụng',      href: '/vinclub/he-thong' },
  { label: 'Điều khoản & Điều kiện', href: '/vinclub/dieu-khoan' },
  { label: 'Thư viện ảnh',          href: '/vinclub/gallery' },
]

const TIERS = [
  {
    id: 'member',
    name: 'Member',
    gradient: 'from-slate-400 to-slate-600',
    textColor: 'text-slate-700',
    border: 'border-slate-300',
    bg: 'bg-slate-50',
    condition: 'Đăng kí miễn phí và hưởng ngay ưu đãi',
    points: null,
    benefits: [
      'Ưu đãi 5% trên giá phòng tốt nhất',
      'Ưu đãi 2% vé vào cửa VinWonders / Safari',
      'Ưu đãi 5% phí sân cỏ, ẩm thực',
    ],
  },
  {
    id: 'gold',
    name: 'Gold',
    gradient: 'from-yellow-400 to-amber-600',
    textColor: 'text-amber-700',
    border: 'border-amber-400',
    bg: 'bg-amber-50',
    condition: 'Tích lũy từ 10tr – <50tr hoặc từ 5 – <25 đêm phòng/năm',
    points: '1%',
    benefits: [
      'Tích điểm 1% trên tất cả chi tiêu hệ sinh thái Vinpearl',
      'Ưu đãi 5% trên giá phòng tốt nhất',
      'Ưu đãi 5% phí sân cỏ, ẩm thực',
    ],
  },
  {
    id: 'platinum',
    name: 'Platinum',
    gradient: 'from-slate-500 to-indigo-500',
    textColor: 'text-indigo-700',
    border: 'border-indigo-400',
    bg: 'bg-indigo-50',
    condition: 'Tích lũy từ 50tr – <100tr hoặc từ 25 – <50 đêm phòng/năm',
    points: '1.5%',
    benefits: [
      'Tích điểm 1,5% trên tất cả chi tiêu hệ sinh thái Vinpearl',
      'Ưu đãi 7% trên giá phòng tốt nhất',
      'Ưu đãi tới 30% dịch vụ ẩm thực',
    ],
  },
  {
    id: 'diamond',
    name: 'Diamond',
    gradient: 'from-cyan-400 to-blue-600',
    textColor: 'text-blue-700',
    border: 'border-blue-400',
    bg: 'bg-blue-50',
    condition: 'Tích lũy từ 100 triệu hoặc từ 50 đêm phòng/năm',
    points: '2%',
    benefits: [
      'Tích điểm 2% trên tất cả chi tiêu hệ sinh thái Vinpearl',
      'Ưu đãi 10% trên giá phòng tốt nhất',
      'Ưu đãi tới 50% dịch vụ ẩm thực',
    ],
  },
]

const ECOSYSTEM = [
  { num: '03', label: 'Quần thể\nPhú Quốc – Nha Trang\n– Nam Hội An', icon: '🏝️' },
  { num: '04', label: 'Sân golf tiêu chuẩn\nquốc tế', icon: '⛳' },
  { num: '08', label: 'Công viên giải trí\nVinWonders, VinKE\n& Vinpearl Safari', icon: '🎢' },
  { num: '10', label: 'Khách sạn\n& Resort', icon: '🏨' },
  { num: '09', label: 'Cơ sở Spa', icon: '💆' },
  { num: '+50', label: 'Nhà hàng & Bar', icon: '🍽️' },
]

const PROMOS = [
  {
    title: 'Quyền lợi khách hàng nâng hạng thẻ VinClub và Quà tặng sinh nhật',
    tag: 'Phú Quốc, Nha Trang, Hội An',
    deadline: '17/01 – 31/12/2026',
    img: 'https://picsum.photos/seed/vc-promo1/480/320',
  },
  {
    title: 'Ưu đãi đặc biệt tại Vinpearl Resort & Spa Nha Trang Bay, đừng bỏ lỡ!',
    tag: 'VinClub Nha Trang',
    deadline: '01/01 – 31/12/2026',
    img: 'https://picsum.photos/seed/vc-promo2/480/320',
  },
  {
    title: 'Đón kỳ nghỉ sôi động cùng ưu đãi độc quyền tại Vinpearl Phú Quốc',
    tag: 'VinClub Phú Quốc',
    deadline: '01/01 – 31/12/2026',
    img: 'https://picsum.photos/seed/vc-promo3/480/320',
  },
  {
    title: 'Ưu đãi kỳ nghỉ kết hợp spa làm đẹp và chăm sóc sức khỏe Nha Trang',
    tag: 'VinClub Nha Trang',
    deadline: '01/06/2023 – 30/11/2026',
    img: 'https://picsum.photos/seed/vc-promo4/480/320',
  },
]

const GUIDES = [
  { icon: '❓', title: 'Câu hỏi thường gặp', desc: 'Giải đáp mọi thắc mắc về VinClub' },
  { icon: '🔒', title: 'Chính sách quyền riêng tư', desc: 'Cam kết bảo mật thông tin thành viên' },
  { icon: '📋', title: 'Điều kiện điều khoản VinClub', desc: 'Quy định và điều khoản chương trình' },
  { icon: '💡', title: 'Hướng dẫn tích tiêu VPoint', desc: 'Cách tích lũy và sử dụng điểm VPoint' },
]

export default function VinClubPage() {
  const [activeTier, setActiveTier] = useState('member')
  const tier = TIERS.find(t => t.id === activeTier)!

  return (
    <>
      <Navbar />

      {/* ── Hero ── */}
      <section className="relative h-[580px] flex items-end overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://picsum.photos/seed/vinclub-hero-beach/1920/667"
          alt="VinClub"
          className="absolute inset-0 w-full h-full object-cover"
          onError={e => { (e.currentTarget as HTMLImageElement).src = 'https://picsum.photos/seed/resort1920/1920/667' }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/20" />

        <div className="relative z-10 w-full pb-16">
          <div className="max-w-7xl mx-auto px-6 flex flex-col items-center text-center">
            <div className="mb-5 px-6 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full">
              <span className="font-bold text-xl tracking-[0.15em]" style={{ color: '#c9a84c' }}>VinClub</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4 drop-shadow-lg">
              Kết nối giá trị – trải nghiệm tinh hoa
            </h1>
            <p className="text-white/70 text-sm sm:text-base mb-8 max-w-lg">
              Chương trình khách hàng thân thiết đẳng cấp của Tập đoàn Vingroup
            </p>
            <div className="flex items-center gap-4">
              <Link
                href="/login"
                className="px-8 py-3 border-2 border-white text-white font-semibold rounded-full hover:bg-white hover:text-gray-900 transition-all text-sm"
              >
                Đăng nhập
              </Link>
              <Link
                href="/login?tab=register"
                className="px-8 py-3 font-semibold rounded-full transition-all shadow-lg text-sm text-[#0a1f3d]"
                style={{ backgroundColor: '#c9a84c' }}
              >
                Tham gia ngay
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Sub-nav ── */}
      <nav className="sticky top-16 z-40 shadow-md" style={{ backgroundColor: '#0a1f3d' }}>
        <div className="max-w-7xl mx-auto px-4 overflow-x-auto">
          <div className="flex items-center gap-0 min-w-max">
            {SUB_NAV.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'px-5 py-4 text-sm font-medium whitespace-nowrap transition-colors border-b-2',
                  item.href === '/vinclub'
                    ? 'border-[#c9a84c] text-[#c9a84c]'
                    : 'border-transparent text-white/70 hover:text-white',
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>

      <main>
        {/* ── Intro ── */}
        <section className="py-16 bg-white">
          <div className="max-w-3xl mx-auto px-6 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold mb-5" style={{ color: '#0a1f3d' }}>
              VinClub – Tận hưởng đặc quyền và ưu đãi bất tận
            </h2>
            <p className="text-gray-600 leading-relaxed">
              VinClub là chương trình khách hàng thân thiết đẳng cấp của Tập đoàn Vingroup, mang đến những đặc quyền
              ưu việt dành riêng cho thành viên khi trải nghiệm các sản phẩm và dịch vụ của các công ty thành viên
              trong hệ sinh thái toàn diện của Tập đoàn.
            </p>
          </div>
        </section>

        {/* ── Membership Tiers ── */}
        <section className="py-16 bg-gray-50">
          <div className="max-w-6xl mx-auto px-6">
            <h2 className="text-center text-2xl font-bold mb-10" style={{ color: '#0a1f3d' }}>
              Hạng thành viên
            </h2>

            {/* Tier tabs */}
            <div className="flex justify-center gap-2 mb-10 flex-wrap">
              {TIERS.map(t => (
                <button
                  key={t.id}
                  onClick={() => setActiveTier(t.id)}
                  className={cn(
                    'px-6 py-2.5 rounded-full text-sm font-semibold transition-all border-2',
                    activeTier === t.id
                      ? `bg-gradient-to-r ${t.gradient} text-white border-transparent shadow-md scale-105`
                      : `bg-white ${t.textColor} ${t.border} hover:shadow`,
                  )}
                >
                  {t.name}
                </button>
              ))}
            </div>

            {/* Tier detail card */}
            <div className={cn('max-w-xl mx-auto rounded-2xl border-2 overflow-hidden shadow-xl', tier.border)}>
              <div className={cn('bg-gradient-to-r p-7 text-white', tier.gradient)}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-white/70 mb-1">Hạng thành viên</p>
                    <h3 className="text-3xl font-bold">{tier.name}</h3>
                    <p className="mt-3 text-sm text-white/80 max-w-xs">{tier.condition}</p>
                  </div>
                  {tier.points && (
                    <div className="shrink-0 bg-white/20 backdrop-blur-sm rounded-2xl px-4 py-3 text-center">
                      <p className="text-2xl font-bold leading-none">{tier.points}</p>
                      <p className="text-xs text-white/80 mt-1">VPoint / chi tiêu</p>
                    </div>
                  )}
                </div>
              </div>
              <div className={cn('p-6', tier.bg)}>
                <ul className="space-y-3 mb-6">
                  {tier.benefits.map(b => (
                    <li key={b} className="flex items-start gap-3 text-sm text-gray-700">
                      <span className={cn('shrink-0 mt-0.5 font-bold', tier.textColor)}>✓</span>
                      {b}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/vinclub/quyen-loi"
                  className={cn(
                    'block w-full text-center py-3 rounded-xl font-semibold text-sm text-white transition-opacity hover:opacity-90',
                    `bg-gradient-to-r ${tier.gradient}`,
                  )}
                >
                  Khám phá tất cả quyền lợi
                </Link>
              </div>
            </div>

            {/* Tier dots */}
            <div className="mt-10 flex items-center justify-center">
              {TIERS.map((t, i) => (
                <div key={t.id} className="flex items-center">
                  <button
                    onClick={() => setActiveTier(t.id)}
                    className={cn(
                      'w-9 h-9 rounded-full border-2 text-xs font-bold transition-all',
                      activeTier === t.id
                        ? `bg-gradient-to-r ${t.gradient} text-white border-transparent shadow-md scale-110`
                        : 'bg-white text-gray-400 border-gray-300 hover:border-gray-400',
                    )}
                  >
                    {t.name[0]}
                  </button>
                  {i < TIERS.length - 1 && <div className="w-14 h-0.5 bg-gray-300" />}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Ecosystem ── */}
        <section className="py-16" style={{ backgroundColor: '#0a1f3d' }}>
          <div className="max-w-6xl mx-auto px-6">
            <h2 className="text-center text-2xl font-bold text-white mb-2">Trải nghiệm thương hiệu</h2>
            <p className="text-center text-white/60 text-sm mb-12">
              Trải nghiệm ngay các đặc quyền chưa từng có trên toàn bộ hệ sinh thái Vinpearl
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 text-center">
              {ECOSYSTEM.map(item => (
                <div key={item.num}>
                  <div className="text-4xl mb-2">{item.icon}</div>
                  <div className="text-3xl font-bold mb-1" style={{ color: '#c9a84c' }}>{item.num}</div>
                  <p className="text-white/70 text-xs leading-relaxed whitespace-pre-line">{item.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-12 text-center">
              <Link
                href="/vinclub/he-thong"
                className="inline-block px-8 py-3 border-2 font-semibold rounded-full transition-all text-sm"
                style={{ borderColor: '#c9a84c', color: '#c9a84c' }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.backgroundColor = '#c9a84c'
                  ;(e.currentTarget as HTMLElement).style.color = '#0a1f3d'
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'
                  ;(e.currentTarget as HTMLElement).style.color = '#c9a84c'
                }}
              >
                Khám phá ngay
              </Link>
            </div>
          </div>
        </section>

        {/* ── Promotions ── */}
        <section className="py-16 bg-white">
          <div className="max-w-6xl mx-auto px-6">
            <div className="flex items-center justify-between mb-10">
              <h2 className="text-2xl font-bold" style={{ color: '#0a1f3d' }}>Ưu đãi VinClub</h2>
              <Link href="/promotions" className="text-sm font-medium hover:underline" style={{ color: '#c9a84c' }}>
                Xem thêm ưu đãi →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {PROMOS.map(p => (
                <article
                  key={p.title}
                  className="rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow border border-gray-100 group"
                >
                  <div className="relative h-44 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.img}
                      alt={p.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={e => { (e.currentTarget as HTMLImageElement).src = 'https://picsum.photos/seed/promo/480/320' }}
                    />
                    <span className="absolute top-2 left-2 text-xs text-white px-2 py-1 rounded-full"
                      style={{ backgroundColor: '#0a1f3d' }}>
                      {p.tag}
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="text-sm font-semibold text-gray-800 line-clamp-2 mb-2">{p.title}</h3>
                    <p className="text-xs text-gray-400">Áp dụng: {p.deadline}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── Guides ── */}
        <section className="py-16 bg-gray-50">
          <div className="max-w-5xl mx-auto px-6">
            <h2 className="text-center text-2xl font-bold mb-10" style={{ color: '#0a1f3d' }}>
              Cẩm nang VinClub
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {GUIDES.map(g => (
                <div
                  key={g.title}
                  className="bg-white rounded-2xl p-6 text-center shadow-sm hover:shadow-md border border-gray-100 hover:border-amber-300 transition-all cursor-pointer"
                >
                  <div className="text-4xl mb-3">{g.icon}</div>
                  <h3 className="text-sm font-bold mb-1" style={{ color: '#0a1f3d' }}>{g.title}</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">{g.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── App Download ── */}
        <section className="py-16" style={{ backgroundColor: '#0a1f3d' }}>
          <div className="max-w-5xl mx-auto px-6">
            <div className="flex flex-col lg:flex-row items-center gap-12">
              <div className="flex-1 text-center lg:text-left">
                <h2 className="text-2xl font-bold text-white mb-6">Tải ứng dụng VinClub</h2>
                <ul className="space-y-4 mb-8">
                  {['Đồng nhất hạng thẻ cao nhất', 'Ưu đãi bất tận', 'Đặc quyền phi tài chính hấp dẫn'].map(item => (
                    <li key={item} className="flex items-center gap-3 text-white/80 text-sm">
                      <span style={{ color: '#c9a84c' }}>✦</span>
                      {item}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/login?tab=register"
                  className="inline-block px-8 py-3 font-bold rounded-full text-sm transition-all"
                  style={{ backgroundColor: '#c9a84c', color: '#0a1f3d' }}
                >
                  Tham gia ngay
                </Link>
              </div>
              <div className="flex flex-col items-center gap-3">
                <div className="bg-white p-4 rounded-2xl shadow-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=https://vinpearl.com/vi/vinclub"
                    alt="QR tải ứng dụng"
                    width={160}
                    height={160}
                    className="rounded-lg"
                    onError={e => { (e.currentTarget as HTMLImageElement).src = 'https://picsum.photos/seed/qr160/160/160' }}
                  />
                </div>
                <p className="text-white/60 text-xs">Quét QR để tải ứng dụng</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  )
}
