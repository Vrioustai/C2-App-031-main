'use client'

import { useEffect, useState, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Navbar } from '@/components/Home/Navbar'
import { Footer } from '@/components/Home/Footer'
import { fetchMeetingVenues } from '@/lib/api'
import type { MeetingVenue } from '@/lib/types'

// ─── Slider data ───────────────────────────────────────────────────────────────
const SLIDES = [
  { src: '/anhbia.jpg.webp' },
  { src: '/9_1719473878.jpg.webp' },
  { src: '/10_1719473879.jpg.webp' },
]

// ─── About cards ──────────────────────────────────────────────────────────────
const ABOUT_ITEMS = [
  {
    id: 'conference',
    title: 'Hội họp & Hội nghị',
    image: 'https://picsum.photos/seed/mice-conference-meeting-hall/915/372',
    desc: 'Tọa lạc tại những điểm đến hàng đầu Việt Nam, TripNest Resort với hệ thống trung tâm hội nghị hiện đại, được trang bị công nghệ tối tân là lựa chọn tuyệt vời cho các sự kiện hội họp, hội nghị của doanh nghiệp và tập đoàn.',
  },
  {
    id: 'wedding',
    title: 'Đám cưới',
    image: 'https://picsum.photos/seed/mice-wedding-ceremony-ballroom/915/372',
    desc: 'Cùng người thân yêu bắt đầu hành trình hạnh phúc tại những khu nghỉ dưỡng sang trọng ven biển, tận hưởng dịch vụ chăm sóc 5 sao chu đáo cho ngày trọng đại nhất của cuộc đời.',
  },
  {
    id: 'team-building',
    title: 'Team building',
    image: 'https://picsum.photos/seed/mice-team-building-outdoor-beach/915/372',
    desc: 'Gắn kết tinh thần đồng đội với những giây phút vui chơi hết mình bên biển xanh, trên các bãi cỏ resort rộng lớn hay những thử thách vượt qua giới hạn bản thân cùng đồng nghiệp.',
  },
]

// ─── Gallery grid ─────────────────────────────────────────────────────────────
const GALLERY = [
  { src: 'https://picsum.photos/seed/mice-gallery-hall-setup/400/480',    span: 'row-span-2' },
  { src: 'https://picsum.photos/seed/mice-gallery-wedding-decor/400/220', span: '' },
  { src: 'https://picsum.photos/seed/mice-gallery-gala-night/400/220',    span: '' },
  { src: 'https://picsum.photos/seed/mice-gallery-outdoor-event/400/220', span: '' },
  { src: 'https://picsum.photos/seed/mice-gallery-boardroom/400/220',     span: '' },
  { src: 'https://picsum.photos/seed/mice-gallery-conference/400/480',    span: 'row-span-2' },
]

// ─── Hero Slider ──────────────────────────────────────────────────────────────
function HeroSlider() {
  const [current, setCurrent] = useState(0)
  const [animating, setAnimating] = useState(false)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  function goTo(idx: number) {
    if (animating || idx === current) return
    setAnimating(true)
    setCurrent(idx)
    setTimeout(() => setAnimating(false), 2000)
  }

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setCurrent(prev => {
        const next = (prev + 1) % SLIDES.length
        return next
      })
    }, 5000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [])

  return (
    <div className="relative w-full h-[500px] sm:h-[600px] lg:h-[700px] overflow-hidden">
      {/* Slides */}
      {SLIDES.map((slide, i) => (
        <div
          key={i}
          className="absolute inset-0 transition-opacity duration-[2000ms] ease-[cubic-bezier(0.7,0,0.3,1)]"
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.58) 100%), linear-gradient(0deg, rgba(48,47,67,0.18) 0%, rgba(48,47,67,0.18) 100%), url(${slide.src})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            opacity: i === current ? 1 : 0,
            zIndex: i === current ? 1 : 0,
          }}
        />
      ))}

      {/* Content */}
      <div className="relative z-10 h-full flex flex-col items-center justify-center text-white text-center px-4">
        <p className="text-xs sm:text-sm font-light tracking-[0.3em] uppercase text-white/70 mb-4">
          TripNest Resort
        </p>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-3 leading-tight">
          Tiện nghi đẳng cấp,<br className="hidden sm:block" /> dẫn bước thành công
        </h1>
        <p className="text-lg sm:text-xl font-light text-white/90 mb-6">
          Hội họp & Sự kiện
        </p>
        <p className="text-sm text-white/70 max-w-xl leading-relaxed hidden sm:block">
          Hệ thống trung tâm hội nghị hiện đại tại những điểm đến hàng đầu Việt Nam — nơi mỗi sự kiện đều trở thành kỷ niệm đáng nhớ
        </p>
        <button
          onClick={() => document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth' })}
          className="mt-8 border border-white/60 text-white text-sm font-semibold px-8 py-3 hover:bg-white hover:text-gray-900 transition-all duration-300"
        >
          Gửi yêu cầu
        </button>
      </div>

      {/* Dot navigation */}
      <div className="absolute bottom-6 left-0 right-0 z-10 flex justify-center gap-2">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            onClick={() => goTo(i)}
            className={`transition-all duration-500 rounded-full ${
              i === current
                ? 'w-6 h-2.5 bg-white'
                : 'w-2.5 h-2.5 bg-white/50 hover:bg-white/80'
            }`}
            aria-label={`Slide ${i + 1}`}
          />
        ))}
      </div>
    </div>
  )
}

// ─── About section ────────────────────────────────────────────────────────────
function AboutSection() {
  function scrollToForm() {
    document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="bg-white py-14">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {ABOUT_ITEMS.map(item => (
            <div key={item.id} className="flex flex-col group">
              {/* Image — exact 915×372 ratio */}
              <div className="relative w-full aspect-[915/372] overflow-hidden">
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
              </div>
              {/* Content */}
              <div className="flex flex-col flex-1 pt-5 pb-6 border-b border-gray-200">
                <h3 className="text-lg font-bold text-gray-900 mb-3">{item.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed mb-5 flex-1">{item.desc}</p>
                <button
                  onClick={scrollToForm}
                  className="self-start text-sm font-semibold text-white bg-primary-700 hover:bg-primary-800 px-6 py-2.5 transition-colors"
                >
                  Gửi yêu cầu
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Discover section (venue list) ────────────────────────────────────────────
function DiscoverSection({ venues }: { venues: MeetingVenue[] }) {
  function maxCap(v: MeetingVenue) {
    return Math.max(v.capacity_theater, v.capacity_banquet, v.capacity_classroom, v.capacity_boardroom)
  }

  return (
    <section className="bg-[#f7f7f7] py-14">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="mb-10">
          <p className="text-xs font-bold tracking-[0.25em] uppercase text-primary-600 mb-2">
            Các điểm đến MICE của TripNest
          </p>
          <p className="text-gray-600 text-sm leading-relaxed max-w-2xl">
            Sở hữu hệ thống không gian hội họp sang trọng cùng các trung tâm hội nghị được trang bị thiết bị hiện đại, TripNest mang đến đa dạng lựa chọn cho các sự kiện và tiệc cưới tại những điểm đến hàng đầu
          </p>
        </div>

        {/* Venue list */}
        <div className="space-y-6">
          {venues.map(v => (
            <div key={v.id} className="bg-white flex flex-col sm:flex-row overflow-hidden group hover:shadow-md transition-shadow duration-300">
              {/* Image — 805×310 ratio */}
              <div className="relative w-full sm:w-[340px] lg:w-[400px] shrink-0 aspect-[805/310] sm:aspect-auto sm:h-auto overflow-hidden">
                <div className="absolute inset-0">
                  <Image
                    src={v.image}
                    alt={v.name_vn}
                    fill
                    className="object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    sizes="(max-width: 640px) 100vw, 400px"
                  />
                </div>
              </div>

              {/* Content */}
              <div className="flex flex-col justify-center px-6 py-5 flex-1">
                <h3 className="text-lg font-bold text-gray-900 mb-1 group-hover:text-primary-700 transition-colors">
                  {v.name_vn}
                </h3>
                <p className="text-sm text-primary-600 font-medium mb-3">{v.tagline}</p>
                <p className="text-xs text-gray-500 leading-relaxed mb-4 line-clamp-2">
                  Sức chứa tối đa {maxCap(v)} khách · {v.area_sqm}m² · {v.floor}
                </p>

                {/* Address + phone — Vinpearl style */}
                <div className="space-y-1.5 mb-4">
                  <div className="flex items-start gap-2 text-xs text-gray-500">
                    {/* Location icon */}
                    <svg className="w-3.5 h-3.5 mt-0.5 shrink-0 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span>{v.address}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    {/* Phone icon */}
                    <svg className="w-3.5 h-3.5 shrink-0 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.948V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                    <span>{v.phone}</span>
                  </div>
                </div>

                {/* Capacity pills */}
                <div className="flex flex-wrap gap-1.5">
                  {v.capacity_theater > 0 && (
                    <span className="text-[11px] bg-primary-50 text-primary-700 px-2 py-0.5 rounded-sm font-medium">
                      Rạp hát: {v.capacity_theater}
                    </span>
                  )}
                  {v.capacity_banquet > 0 && (
                    <span className="text-[11px] bg-primary-50 text-primary-700 px-2 py-0.5 rounded-sm font-medium">
                      Tiệc: {v.capacity_banquet}
                    </span>
                  )}
                  {v.capacity_boardroom > 0 && (
                    <span className="text-[11px] bg-primary-50 text-primary-700 px-2 py-0.5 rounded-sm font-medium">
                      Họp: {v.capacity_boardroom}
                    </span>
                  )}
                  <span className="text-[11px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-sm font-medium">
                    {v.area_sqm}m²
                  </span>
                </div>
              </div>

              {/* Right CTA */}
              <div className="hidden lg:flex flex-col items-center justify-center px-6 py-5 border-l border-gray-100 shrink-0 w-40">
                <button
                  onClick={() => document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth' })}
                  className="text-xs font-semibold text-white bg-primary-700 hover:bg-primary-800 px-5 py-2.5 w-full text-center transition-colors"
                >
                  Gửi yêu cầu
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Gallery section ──────────────────────────────────────────────────────────
function GallerySection() {
  return (
    <section className="bg-white py-14">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-7">
          <p className="text-xs font-bold tracking-[0.25em] uppercase text-primary-600">
            Thư viện ảnh
          </p>
          <Link
            href="/gallery"
            className="text-sm text-gray-500 hover:text-primary-700 font-medium flex items-center gap-1 transition-colors"
          >
            Xem thêm
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>

        {/* Mosaic grid — 3 columns */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3" style={{ gridTemplateRows: 'auto auto' }}>
          {/* Col 1: tall image (row-span-2) */}
          <div className="row-span-2 relative overflow-hidden group cursor-pointer">
            <Image
              src={GALLERY[0].src}
              alt="Gallery 1"
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-500"
              sizes="33vw"
            />
          </div>
          {/* Col 2: two images */}
          <div className="relative aspect-[4/3] overflow-hidden group cursor-pointer">
            <Image
              src={GALLERY[1].src}
              alt="Gallery 2"
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-500"
              sizes="33vw"
            />
          </div>
          <div className="relative aspect-[4/3] overflow-hidden group cursor-pointer hidden sm:block">
            <Image
              src={GALLERY[2].src}
              alt="Gallery 3"
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-500"
              sizes="33vw"
            />
          </div>
          {/* Row 2 */}
          <div className="relative aspect-[4/3] overflow-hidden group cursor-pointer">
            <Image
              src={GALLERY[3].src}
              alt="Gallery 4"
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-500"
              sizes="33vw"
            />
          </div>
          <div className="relative aspect-[4/3] overflow-hidden group cursor-pointer hidden sm:block">
            <Image
              src={GALLERY[4].src}
              alt="Gallery 5"
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-500"
              sizes="33vw"
            />
          </div>
        </div>
      </div>
    </section>
  )
}

// ─── Contact form ─────────────────────────────────────────────────────────────
const VENUE_OPTIONS = [
  'Đại sảnh Grand Ballroom (600 khách)',
  'Phòng hội thảo Ocean (200 khách)',
  'Executive Boardroom (20 khách)',
  'Phòng nhóm A–D (40 khách)',
  'Bãi cỏ sự kiện ngoài trời (300 khách)',
  'Không gian bãi biển (150 khách)',
  'Chưa quyết định',
]

const COUNTRY_CODES = ['+84 (VN)', '+1 (US)', '+81 (JP)', '+82 (KR)', '+86 (CN)', '+65 (SG)', '+61 (AU)']

type FormState = {
  cong_ty: string; ten_khach_hang: string; email: string
  country_code: string; so_dien_thoai: string
  dia_diem: string; ngay_du_kien: string; ghi_chu: string
}

function ContactForm() {
  const [form, setForm] = useState<FormState>({
    cong_ty: '', ten_khach_hang: '', email: '',
    country_code: '+84 (VN)', so_dien_thoai: '',
    dia_diem: '', ngay_du_kien: '', ghi_chu: '',
  })
  const [submitted, setSubmitted] = useState(false)
  const [errors, setErrors] = useState<Partial<FormState>>({})

  function set(k: keyof FormState) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setForm(f => ({ ...f, [k]: e.target.value }))
      setErrors(er => ({ ...er, [k]: '' }))
    }
  }

  function validate() {
    const e: Partial<FormState> = {}
    if (!form.ten_khach_hang.trim()) e.ten_khach_hang = 'Vui lòng nhập tên khách hàng'
    if (!form.email.trim() || !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Email không hợp lệ'
    if (!form.so_dien_thoai.trim()) e.so_dien_thoai = 'Vui lòng nhập số điện thoại'
    return e
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setSubmitted(true)
  }

  const inputCls = (err?: string) =>
    `w-full border ${err ? 'border-red-400' : 'border-gray-300'} bg-white px-4 py-3 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-primary-500 transition-colors`

  return (
    <section id="contact-form" className="bg-[#f7f7f7] py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mx-auto">
          <p className="text-xs font-bold tracking-[0.25em] uppercase text-primary-600 mb-2 text-center">
            Liên hệ với chúng tôi
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 text-center mb-2">
            Gửi yêu cầu tổ chức sự kiện
          </h2>
          <p className="text-gray-500 text-sm text-center mb-10">
            Đội ngũ MICE của chúng tôi sẽ liên hệ lại trong vòng 24 giờ
          </p>

          {submitted ? (
            <div className="bg-white px-8 py-12 text-center">
              <div className="text-5xl mb-4">✅</div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Yêu cầu đã được ghi nhận!</h3>
              <p className="text-gray-500 text-sm">Chuyên viên MICE sẽ liên hệ với <strong>{form.ten_khach_hang}</strong> trong vòng 24 giờ làm việc.</p>
              <button
                onClick={() => setSubmitted(false)}
                className="mt-6 text-sm text-primary-600 hover:underline font-medium"
              >
                Gửi yêu cầu khác
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-white px-6 sm:px-8 py-8 space-y-5" noValidate>
              {/* Công ty */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Công ty</label>
                <input
                  type="text"
                  placeholder="Nhập tên công ty"
                  value={form.cong_ty}
                  onChange={set('cong_ty')}
                  className={inputCls()}
                />
              </div>

              {/* Tên khách hàng */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Tên khách hàng <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Nhập tên khách hàng"
                  value={form.ten_khach_hang}
                  onChange={set('ten_khach_hang')}
                  className={inputCls(errors.ten_khach_hang)}
                />
                {errors.ten_khach_hang && <p className="text-xs text-red-500 mt-1">{errors.ten_khach_hang}</p>}
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  placeholder="Nhập email"
                  value={form.email}
                  onChange={set('email')}
                  className={inputCls(errors.email)}
                />
                {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
              </div>

              {/* Phone row */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Số điện thoại <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  <select
                    value={form.country_code}
                    onChange={set('country_code')}
                    className="border border-gray-300 bg-white px-3 py-3 text-sm text-gray-700 focus:outline-none focus:border-primary-500 w-36 shrink-0"
                  >
                    {COUNTRY_CODES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <input
                    type="tel"
                    placeholder="Nhập số điện thoại"
                    value={form.so_dien_thoai}
                    onChange={set('so_dien_thoai')}
                    className={`flex-1 ${inputCls(errors.so_dien_thoai)}`}
                  />
                </div>
                {errors.so_dien_thoai && <p className="text-xs text-red-500 mt-1">{errors.so_dien_thoai}</p>}
              </div>

              {/* Địa điểm */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Địa điểm tổ chức</label>
                <select
                  value={form.dia_diem}
                  onChange={set('dia_diem')}
                  className={inputCls()}
                >
                  <option value="">— Chọn địa điểm —</option>
                  {VENUE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>

              {/* Ngày */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Ngày dự kiến</label>
                <input
                  type="date"
                  value={form.ngay_du_kien}
                  onChange={set('ngay_du_kien')}
                  min={new Date().toISOString().split('T')[0]}
                  className={inputCls()}
                />
              </div>

              {/* Ghi chú */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Ghi chú</label>
                <textarea
                  rows={5}
                  placeholder="Vui lòng ghi chú nếu có (số lượng khách, yêu cầu đặc biệt...)"
                  value={form.ghi_chu}
                  onChange={set('ghi_chu')}
                  className={`${inputCls()} resize-none`}
                />
              </div>

              <button
                type="submit"
                className="w-full bg-primary-700 hover:bg-primary-800 text-white font-bold py-4 text-sm tracking-wide transition-colors"
              >
                Gửi ngay
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}

// ─── Page ──────────────────────────────────────────────────────────────────────
export default function MeetingsPage() {
  const [venues, setVenues] = useState<MeetingVenue[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchMeetingVenues()
      .then(setVenues)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Hero slider with 3 images */}
      <HeroSlider />

      {/* About: Hội họp | Đám cưới | Team building */}
      <AboutSection />

      {/* Discover: venue list */}
      {!loading && venues.length > 0 && <DiscoverSection venues={venues} />}

      {/* Gallery mosaic */}
      <GallerySection />

      {/* Contact form */}
      <ContactForm />

      <Footer />
    </div>
  )
}
