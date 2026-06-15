'use client'

import { useState, useMemo, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Navbar } from '@/components/Home/Navbar'
import { Footer } from '@/components/Home/Footer'

// ─── Types ────────────────────────────────────────────────────────────────────
interface NewsItem {
  img: string
  title: string
  date: string
  views: string
  summary: string
  tag: string
}

interface Destination {
  tag: string
  label: string
  img: string
}

// ─── Constants ────────────────────────────────────────────────────────────────
const F = '/Cẩm nang du lịch_files/'

// Destination slider — 8 items matching Vinpearl HTML swiper order
const DESTINATIONS: Destination[] = [
  { tag: 'bac-ninh',   label: 'Bắc Ninh',   img: F + 'diem-den-bac-ninh_1751355273.jpg.webp' },
  { tag: 'phu-quoc',   label: 'Phú Quốc',   img: F + 'Phu-Quoc_1684465617.jpg.webp' },
  { tag: 'nha-trang',  label: 'Nha Trang',  img: F + 'Hinh-anh-Vinpearl-Nha-Trang-Banner-16x9.jpg.webp' },
  { tag: 'hoi-an',     label: 'Hội An',     img: F + 'Hinh-anh-Vinpearl-Resort-&-Golf-Nam-Hoi-An-Banner-16x9-so-1_0.png.webp' },
  { tag: 'ha-long',    label: 'Hạ Long',    img: F + 'ha-long-bay-in-vietnam-thumb_1648435339.jpg.webp' },
  { tag: 'quang-ninh', label: 'Quảng Ninh', img: F + '1015998_15120409390038243694.jpg.webp' },
  { tag: 'ha-tinh',    label: 'Hà Tĩnh',    img: F + 'Ha-Tinh_1684465686.jpg.webp' },
  { tag: 'nghe-an',    label: 'Nghệ An',    img: F + 'Nghe-An_1684465737.jpg.webp' },
]

const ALL_ARTICLES: NewsItem[] = [
  {
    img: F + 'banner-chung_1767000944.jpg.webp',
    title: '[Double Day 6.6] - Đặt phòng ngày đôi, săn deal có quà',
    date: '04/06/2026', views: '5.119',
    summary: 'Vào ngày đôi hàng tháng, với mỗi đơn đặt phòng thành công từ 5.000.000 VNĐ, Quý khách sẽ nhận ngay một lượt tham gia vòng quay may mắn để nhận về những phần quà "bí mật" đầy bất ngờ từ TripNest.',
    tag: 'uu-dai',
  },
  {
    img: F + 'combo-vinpearl-nha-trang-2-ngay-1-dem-thump_1637471124_0.jpg.webp',
    title: 'Combo TripNest Nha Trang 2 ngày 1 đêm — Kỳ nghỉ trọn vẹn, giá siêu ƯU ĐÃI',
    date: '29/05/2026', views: '113.061',
    summary: 'Combo TripNest Nha Trang 2 ngày 1 đêm gói gọn nhiều dịch vụ tiện ích cho khách hàng gồm nơi nghỉ dưỡng đẳng cấp, ẩm thực phong phú… với chi phí đặc biệt hấp dẫn.',
    tag: 'nha-trang',
  },
  {
    img: F + 'dat_phong_Vinpearl_Nha_Trang_1_0.png',
    title: 'Hướng dẫn cách đặt phòng TripNest Nha Trang NHANH — GIÁ TỐT 2026',
    date: '27/05/2026', views: '21.786',
    summary: 'Hướng dẫn cách đặt phòng TripNest Nha Trang nhanh nhất qua web chính thức. Bí quyết săn combo giá tốt, cách thanh toán và những lỗi thường gặp cần tránh khi đặt phòng.',
    tag: 'nha-trang',
  },
  {
    img: F + 'Hinh-anh-gia-phong-vinpearl-phu-quoc.jpg.webp',
    title: '[CẬP NHẬT] Giá phòng TripNest Phú Quốc MỚI NHẤT 2026',
    date: '26/05/2026', views: '82.675',
    summary: 'TripNest Phú Quốc là quần thể nghỉ dưỡng có chất lượng tốt với đa dạng dịch vụ, tiện ích đáp ứng nhiều nhu cầu của du khách. Giá phòng bao gồm khách sạn và villa sang trọng.',
    tag: 'phu-quoc',
  },
  {
    img: F + 'gia-phong-vinpearl-nha-trang-08.jpg.webp',
    title: 'Cập nhật giá phòng TripNest Nha Trang [MỚI NHẤT 2026]',
    date: '25/05/2026', views: '105.822',
    summary: 'Bạn đang tìm hiểu giá phòng TripNest Nha Trang? Tham khảo bảng giá phòng mới nhất về các loại phòng khách sạn, villa sang trọng và những gợi ý hữu ích để đặt phòng giá tốt nhất.',
    tag: 'nha-trang',
  },
  {
    img: F + 'hinh-anh-kinh-nghiem-di-vinpearl-nha-trang-8.jpg.webp',
    title: 'Kinh nghiệm du lịch TripNest Nha Trang: Ăn gì, chơi gì, ở đâu, chi phí?',
    date: '22/05/2026', views: '213.471',
    summary: 'TripNest Nha Trang là điểm đến lý tưởng cho mọi du khách. Để dễ dàng hơn trong việc lên kế hoạch cho chuyến đi sắp tới từ ăn ở, đi lại, vui chơi — hãy đọc ngay bài viết này.',
    tag: 'nha-trang',
  },
  {
    img: F + 'cac-loai-phong-o-vinpearl-nha-trang-3.jpg.webp',
    title: 'Hệ thống các loại phòng ở TripNest Nha Trang đầy đủ, mới nhất 2026',
    date: '21/05/2026', views: '28.276',
    summary: 'TripNest Nha Trang mang đến đa dạng lựa chọn lưu trú, từ khách sạn ngay trung tâm, resort biển sang trọng, đến villa cao cấp và không gian nghỉ dưỡng riêng tư.',
    tag: 'nha-trang',
  },
  {
    img: F + 'kinh-nghiem-du-lich-nha-trang-thumb_1690521783.jpg.webp',
    title: 'Du lịch Nha Trang nên đi đâu? Gợi ý 21 điểm đến HOT nhất 2026',
    date: '20/05/2026', views: '353.510',
    summary: 'Du lịch Nha Trang nên đi đâu? Nổi tiếng với tên gọi "Thành phố biển", Nha Trang sở hữu vô số điểm tham quan hấp dẫn từ bãi biển, đảo ngọc đến khu vui chơi giải trí hiện đại.',
    tag: 'nha-trang',
  },
  {
    img: F + 'lich-bieu-dien-vinpearl-nha-trang-2022-thumb_1643266170.jpg.webp',
    title: '[UPDATE] Lịch biểu diễn TripNest Nha Trang MỚI NHẤT 2026',
    date: '20/05/2026', views: '142.975',
    summary: 'Ngoài các hoạt động vui chơi hấp dẫn, bạn sẽ không muốn bỏ lỡ những màn trình diễn độc đáo tại TripNest Nha Trang. Lịch biểu diễn cập nhật mới nhất năm 2026.',
    tag: 'nha-trang',
  },
  {
    img: F + 'dac-san-phu-quoc-lam-qua_1649947539.jpg.webp',
    title: '18 Đặc sản Phú Quốc làm quà ý nghĩa kèm địa chỉ mua uy tín',
    date: '20/05/2026', views: '293.105',
    summary: 'Đặc sản Phú Quốc làm quà có gì? 18 món quà biếu tặng rất độc đáo của đảo ngọc: nước mắm Phú Quốc, tiêu Phú Quốc, rượu sim, hải sản khô và nhiều đặc sản thú vị khác.',
    tag: 'phu-quoc',
  },
  {
    img: F + 'du-lich-nha-trang_1659071315.JPG.webp',
    title: 'Kinh nghiệm du lịch Nha Trang tự túc siêu tiết kiệm từ A đến Z',
    date: '18/05/2026', views: '189.432',
    summary: 'Nha Trang tự túc không còn là bài toán khó. Cẩm nang đầy đủ về cách di chuyển, ăn uống, lựa chọn khách sạn và điểm tham quan phù hợp với mọi ngân sách.',
    tag: 'nha-trang',
  },
  {
    img: F + 'du-lich-hoi-an_1659072375.JPG.webp',
    title: 'Kinh nghiệm du lịch Hội An trọn bộ: Thời gian đi lại, ăn ở, vui chơi',
    date: '15/05/2026', views: '276.841',
    summary: 'Hội An đẹp ở bất kỳ mùa nào. Cẩm nang du lịch Hội An đầy đủ nhất từ cách di chuyển, khách sạn, nhà hàng đến những địa điểm check-in nổi tiếng nhất phố cổ.',
    tag: 'hoi-an',
  },
  {
    img: F + 'ha-long-bay-in-vietnam-thumb_1648435339.jpg.webp',
    title: 'Du lịch Hạ Long — Kinh nghiệm trọn bộ cho chuyến đi đáng nhớ 2026',
    date: '10/05/2026', views: '198.765',
    summary: 'Hạ Long Bay — di sản thiên nhiên thế giới với hơn 1.600 hòn đảo. Hướng dẫn chi tiết cách đặt tour du thuyền, lịch trình 2-3 ngày và những kinh nghiệm quý báu.',
    tag: 'ha-long',
  },
  {
    img: F + '1015998_15120409390038243694.jpg.webp',
    title: 'Khám phá Quảng Ninh — Hơn cả Hạ Long, xứ sở kỳ quan thiên nhiên',
    date: '08/05/2026', views: '78.340',
    summary: 'Quảng Ninh không chỉ có vịnh Hạ Long. Từ Cô Tô, Vân Đồn, Uông Bí đến Móng Cái — hành trình khám phá xứ mỏ với vô số điểm đến còn chưa được nhiều du khách biết đến.',
    tag: 'quang-ninh',
  },
  {
    img: F + 'Ha-Tinh_1684465686.jpg.webp',
    title: 'Du lịch Hà Tĩnh — Khám phá vùng đất di sản và bãi biển hoang sơ',
    date: '05/05/2026', views: '45.123',
    summary: 'Hà Tĩnh với Thiên Cầm, Xuân Thành, biển Thạch Hải... là điểm đến mới nổi hấp dẫn. Hướng dẫn lịch trình, điểm tham quan và ẩm thực đặc sắc xứ Nghệ Tĩnh.',
    tag: 'ha-tinh',
  },
  {
    img: F + 'Nghe-An_1684465737.jpg.webp',
    title: 'Du lịch Nghệ An — Vùng đất lịch sử, biển Cửa Lò và ẩm thực đặc sắc',
    date: '03/05/2026', views: '58.912',
    summary: 'Nghệ An — quê hương Chủ tịch Hồ Chí Minh với biển Cửa Lò trong xanh, vườn quốc gia Pù Mát hùng vĩ và văn hóa miền Tây xứ Nghệ phong phú.',
    tag: 'nghe-an',
  },
  {
    img: F + 'diem-den-bac-ninh_1751355273.jpg.webp',
    title: 'Điểm đến Bắc Ninh — Xứ Kinh Bắc với di sản dân ca quan họ và làng nghề',
    date: '01/05/2026', views: '32.987',
    summary: 'Bắc Ninh — cái nôi của dân ca Quan họ và nền văn hóa Kinh Bắc nghìn năm. Khám phá chùa Dâu, đền Đô, làng tranh Đông Hồ và không gian văn hóa độc đáo.',
    tag: 'bac-ninh',
  },
]

const SIDEBAR_TAGS = [
  { label: 'Du lịch Phú Quốc',  tag: 'phu-quoc'   },
  { label: 'Du lịch Nha Trang', tag: 'nha-trang'  },
  { label: 'Du lịch Hội An',    tag: 'hoi-an'     },
  { label: 'Du lịch Hạ Long',   tag: 'ha-long'    },
  { label: 'Du lịch Việt Nam',  tag: ''           },
]

const HOT_PROMOS = [
  { img: '/Ưu đãi & Khuyến mãi _ Vinpearl official website_files/uu-dai-cuoi-tuan_1679288688.jpg.webp', label: 'Early Bird Hè 2026 — Giảm 20%', price: 'Từ 1.500.000 VNĐ' },
  { img: '/Ưu đãi & Khuyến mãi _ Vinpearl official website_files/uu-dai-khuyen-mai_1684378388.jpg.webp', label: 'Honeymoon Special — Quà tặng 2 triệu', price: 'Gói đặc biệt' },
  { img: '/uu-dai-khuyen-mai_1684378388.jpg.webp', label: 'Kids Stay Free — Trẻ em miễn phí', price: 'Mã: KIDSFREE' },
]

// ─── Banner ────────────────────────────────────────────────────────────────────
function Banner({ search, onSearch }: { search: string; onSearch: (v: string) => void }) {
  return (
    <div
      className="relative h-52 sm:h-64 lg:h-72 flex items-center overflow-hidden"
      style={{
        background: `linear-gradient(180deg,rgba(0,0,0,.3) 0%,rgba(0,0,0,.55) 100%), url(/cam-nang-du-lich_1656401788.JPG.webp) center/cover no-repeat`,
      }}
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 text-white w-full">
        <p className="text-xs tracking-[0.25em] uppercase text-white/60 mb-2">TripNest</p>
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-3 leading-tight">
          Vì cuộc đời là những chuyến đi
        </h1>
        <p className="text-white/75 text-sm max-w-lg leading-relaxed mb-4">
          Chuyên trang thông tin, cẩm nang du lịch hàng đầu Việt Nam. Theo dõi TripNest để hành trình du lịch của bạn luôn trọn vẹn!
        </p>
        {/* Mobile inline search */}
        <div className="flex sm:hidden items-center bg-white/15 backdrop-blur-sm border border-white/30 max-w-xs">
          <input
            type="text"
            placeholder="Tìm kiếm từ khoá"
            value={search}
            onChange={e => onSearch(e.target.value)}
            className="flex-1 px-3 py-2 text-sm text-white bg-transparent placeholder:text-white/60 outline-none"
          />
          <span className="pr-3 text-white/70">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
            </svg>
          </span>
        </div>
      </div>
    </div>
  )
}

// ─── Destination slider — shows exactly 5, arrows reveal the rest ─────────────
const VISIBLE = 5
const SLIDER_GAP = 16
const SLIDER_TOTAL = DESTINATIONS.length // 8 → max startIndex = 3

function DestinationSlider({
  activeTag,
  onSelect,
}: {
  activeTag: string
  onSelect: (tag: string) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const startRef     = useRef(0)
  const [tx, setTx]  = useState(0)

  function slide(dir: 1 | -1) {
    const el = containerRef.current
    if (!el) return
    const ns = Math.max(0, Math.min(SLIDER_TOTAL - VISIBLE, startRef.current + dir))
    if (ns === startRef.current) return
    startRef.current = ns
    const cardW = (el.clientWidth - SLIDER_GAP * (VISIBLE - 1)) / VISIBLE
    setTx(ns * (cardW + SLIDER_GAP))
  }

  const atStart = tx === 0
  const atEnd   = startRef.current >= SLIDER_TOTAL - VISIBLE

  return (
    <div className="destination-slider bg-white border-b border-gray-100">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5">
        <div className="relative flex items-center gap-2">

          {/* Prev arrow */}
          <button
            onClick={() => slide(-1)}
            disabled={atStart}
            aria-label="Điểm đến trước"
            className={`flex-shrink-0 w-9 h-9 flex items-center justify-center border transition-colors ${
              atStart
                ? 'border-gray-200 text-gray-300 cursor-not-allowed'
                : 'border-gray-300 text-gray-600 hover:border-primary-500 hover:text-primary-700 shadow-sm'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          {/* Overflow-hidden viewport — shows exactly VISIBLE cards */}
          <div ref={containerRef} className="flex-1 overflow-hidden">
            <div
              className="flex transition-transform duration-300 ease-in-out"
              style={{
                gap: `${SLIDER_GAP}px`,
                transform: `translateX(-${tx}px)`,
              }}
            >
              {DESTINATIONS.map(d => (
                <button
                  key={d.tag}
                  onClick={() => onSelect(activeTag === d.tag ? '' : d.tag)}
                  className="group relative flex-shrink-0 focus:outline-none"
                  style={{ width: `calc((100% - ${SLIDER_GAP * (VISIBLE - 1)}px) / ${VISIBLE})` }}
                >
                  {/* 215×226 ratio */}
                  <div className={`relative overflow-hidden aspect-[215/226] w-full transition-all duration-200 ${
                    activeTag === d.tag ? 'ring-2 ring-primary-600 ring-offset-1' : ''
                  }`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={d.img}
                      alt={d.label}
                      loading="lazy"
                      width={215}
                      height={226}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end justify-center pb-2.5">
                      <span className={`text-xs font-bold text-center leading-tight px-1 transition-colors ${
                        activeTag === d.tag ? 'text-yellow-300' : 'text-white'
                      }`}>
                        {d.label}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Next arrow */}
          <button
            onClick={() => slide(1)}
            disabled={atEnd}
            aria-label="Điểm đến tiếp theo"
            className={`flex-shrink-0 w-9 h-9 flex items-center justify-center border transition-colors ${
              atEnd
                ? 'border-gray-200 text-gray-300 cursor-not-allowed'
                : 'border-gray-300 text-gray-600 hover:border-primary-500 hover:text-primary-700 shadow-sm'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>

        </div>
      </div>
    </div>
  )
}

// ─── News card ─────────────────────────────────────────────────────────────────
function NewsCard({ item }: { item: NewsItem }) {
  const router = useRouter()
  return (
    <div
      className="news-item cursor-pointer group"
      onClick={() => router.push(`/chat?q=${encodeURIComponent(`Tôi muốn tìm hiểu về: ${item.title}`)}`)}
    >
      <div className="img-wrapper overflow-hidden aspect-[364/302] w-full bg-gray-100 relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.img}
          alt={item.title}
          loading="lazy"
          width={364}
          height={302}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
      </div>
      <div className="info-wrapper pt-3">
        <h3 className="news-item-tit text-sm font-bold text-gray-900 leading-snug mb-2 line-clamp-2 group-hover:text-primary-700 transition-colors">
          {item.title}
        </h3>
        <div className="data_n_view flex items-center gap-3 text-xs text-gray-400 mb-2">
          <span className="date">{item.date}</span>
          <span className="flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            {item.views}
          </span>
        </div>
        <p className="summary text-xs text-gray-500 leading-relaxed line-clamp-3">
          {item.summary}
        </p>
      </div>
    </div>
  )
}

// ─── Sidebar promo card ────────────────────────────────────────────────────────
function PromoSidebarCard({ img, label, price }: { img: string; label: string; price: string }) {
  return (
    <Link href="/promotions" className="nfu-item flex gap-3 group py-3 border-b border-gray-100 last:border-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={img}
        alt={label}
        loading="lazy"
        width={90}
        height={72}
        className="w-[90px] h-[72px] object-cover rounded flex-shrink-0 group-hover:opacity-90 transition-opacity"
        onError={(e) => { (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/promo-side/90/72' }}
      />
      <div className="flex flex-col justify-center">
        <p className="text-xs text-primary-600 font-medium mb-1">Giá chỉ từ <span className="font-bold">{price}</span></p>
        <p className="text-xs text-gray-700 font-semibold line-clamp-2 group-hover:text-primary-700 transition-colors leading-snug">{label}</p>
      </div>
    </Link>
  )
}

// ─── Pagination ────────────────────────────────────────────────────────────────
function Pagination({ page, total, perPage, onChange }: {
  page: number; total: number; perPage: number; onChange: (p: number) => void
}) {
  const totalPages = Math.ceil(total / perPage)
  if (totalPages <= 1) return null
  const pages = Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1)
  return (
    <div className="flex justify-center items-center gap-1 mt-10">
      {pages.map(p => (
        <button
          key={p}
          onClick={() => onChange(p)}
          className={`w-9 h-9 text-sm font-semibold rounded-full transition-colors ${
            p === page ? 'bg-primary-700 text-white' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          {p}
        </button>
      ))}
      {totalPages > 5 && (
        <>
          <span className="text-gray-400 px-1">…</span>
          <button
            onClick={() => onChange(page < totalPages ? page + 1 : totalPages)}
            className="w-9 h-9 text-sm font-semibold text-gray-500 hover:bg-gray-100 rounded-full transition-colors"
          >
            »
          </button>
        </>
      )}
    </div>
  )
}

// ─── Page ──────────────────────────────────────────────────────────────────────
const PER_PAGE = 10

export default function NewsPage() {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [activeTag, setTag] = useState('')
  const [page, setPage]     = useState(1)

  function selectTag(tag: string) {
    setTag(tag)
    setPage(1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const filtered = useMemo(() => {
    let list = ALL_ARTICLES
    if (activeTag) list = list.filter(a => a.tag === activeTag)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(a => a.title.toLowerCase().includes(q) || a.summary.toLowerCase().includes(q))
    }
    return list
  }, [activeTag, search])

  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  const activeDestLabel = DESTINATIONS.find(d => d.tag === activeTag)?.label
    ?? SIDEBAR_TAGS.find(t => t.tag === activeTag)?.label

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <Banner search={search} onSearch={v => { setSearch(v); setPage(1) }} />

      <DestinationSlider activeTag={activeTag} onSelect={selectTag} />

      {/* Main layout */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col lg:flex-row gap-8">

          {/* ── col-lg-8 news-listing ── */}
          <div className="flex-1 min-w-0">
            <div className="mb-5 pb-3 border-b border-gray-200">
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2 flex-wrap">
                {activeDestLabel
                  ? `Du lịch ${activeDestLabel}`
                  : search
                    ? `Kết quả: "${search}"`
                    : 'Tin mới nhất'
                }
                <span className="text-xs font-normal text-gray-400">({filtered.length} bài)</span>
                {(activeTag || search) && (
                  <button
                    onClick={() => { setTag(''); setSearch(''); setPage(1) }}
                    className="text-xs text-primary-600 font-semibold hover:underline"
                  >
                    × Xem tất cả
                  </button>
                )}
              </h2>
            </div>

            {/* 2-column grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-8">
              {paginated.length > 0
                ? paginated.map((item, i) => <NewsCard key={i} item={item} />)
                : (
                  <div className="col-span-2 text-center py-12 text-gray-400">
                    <p className="text-4xl mb-3">📭</p>
                    <p className="text-sm">Không tìm thấy bài viết cho điểm đến này</p>
                    <button
                      onClick={() => { setTag(''); setSearch('') }}
                      className="mt-4 text-xs text-primary-600 font-semibold hover:underline"
                    >
                      Xem tất cả bài viết
                    </button>
                  </div>
                )
              }
            </div>

            <Pagination
              page={page}
              total={filtered.length}
              perPage={PER_PAGE}
              onChange={p => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
            />
          </div>

          {/* ── col-lg-4 sidebar ── */}
          <aside className="w-full lg:w-72 xl:w-80 shrink-0">

            {/* Search — hidden on mobile (already in banner), visible on desktop */}
            <div className="hidden sm:block search-block mb-7">
              <div className="mb-3 pb-2 border-b border-gray-200">
                <h2 className="text-base font-bold text-gray-900">Tìm kiếm</h2>
              </div>
              <form
                onSubmit={e => { e.preventDefault(); setPage(1) }}
                className="flex items-center border border-gray-300 overflow-hidden"
              >
                <input
                  type="text"
                  placeholder="Tìm kiếm từ khoá"
                  value={search}
                  onChange={e => { setSearch(e.target.value); setPage(1) }}
                  className="flex-1 px-3 py-2.5 text-sm text-gray-700 placeholder:text-gray-400 outline-none"
                />
                <button type="submit" className="px-3 py-2.5 bg-primary-700 hover:bg-primary-800 text-white transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
                  </svg>
                </button>
              </form>
            </div>

            {/* Promo block */}
            <div className="promo-block mb-7">
              <div className="mb-3 pb-2 border-b border-gray-200">
                <h2 className="text-base font-bold text-gray-900">Ưu đãi hot nhất</h2>
              </div>
              <div>
                {HOT_PROMOS.map((p, i) => (
                  <PromoSidebarCard key={i} img={p.img} label={p.label} price={p.price} />
                ))}
                <Link href="/promotions" className="block text-center text-xs text-primary-600 font-semibold hover:underline mt-3">
                  Xem tất cả ưu đãi →
                </Link>
              </div>
            </div>

            {/* Tag wrapper */}
            <div className="tag-wrapper mb-7">
              <div className="mb-3 pb-2 border-b border-gray-200">
                <h2 className="text-base font-bold text-gray-900">Tag</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {SIDEBAR_TAGS.map(t => (
                  <button
                    key={t.tag}
                    onClick={() => selectTag(activeTag === t.tag ? '' : t.tag)}
                    className={`text-xs px-3 py-1.5 border transition-colors ${
                      activeTag === t.tag
                        ? 'bg-primary-700 text-white border-primary-700'
                        : 'text-gray-600 border-gray-300 hover:border-primary-500 hover:text-primary-700'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* AI Chat CTA */}
            <div className="bg-gradient-to-br from-primary-800 to-primary-600 p-5 text-white text-center">
              <p className="text-xs font-bold tracking-wider uppercase text-white/70 mb-2">TripNest AI</p>
              <p className="text-sm font-bold mb-2">Hỏi AI về điểm đến</p>
              <p className="text-xs text-white/70 mb-4 leading-relaxed">
                Lịch trình, ăn gì, ở đâu, chi phí... AI tư vấn ngay lập tức
              </p>
              <button
                onClick={() => router.push('/chat')}
                className="w-full bg-white text-primary-800 text-xs font-bold py-2.5 hover:bg-primary-50 transition-colors"
              >
                Chat với AI ngay
              </button>
            </div>

          </aside>
        </div>
      </div>

      <Footer />
    </div>
  )
}
