'use client'

import { Navbar } from '@/components/Home/Navbar'
import { Footer } from '@/components/Home/Footer'

// ─── Image folder paths ────────────────────────────────────────────────────────
const HOIHOP = '/Hội họp & Sự kiện _ Vinpearl_files/'
const PF     = '/Ưu đãi & Khuyến mãi _ Vinpearl official website_files/'

// ─── Vinpearl exact exp-block data ────────────────────────────────────────────
// Layout: flex-wrap, justify-between
// Row 1: item-1 (741/1170 wide) + item-2 (409/1170 wide)
// Row 2: item-3 (409/1170 wide) + item-4 (741/1170 wide)
const EXP_ITEMS = [
  {
    size: '741',
    img: '/banner-khach-san_1673594319.jpg.webp',
    title: 'Nghỉ dưỡng',
    desc: 'Trải mình bên những bãi biển hấp dẫn nhất thế giới, TripNest mang đến trải nghiệm nghỉ dưỡng trọn vẹn nhất',
    href: '/hotels',
    q: '',
  },
  {
    size: '409',
    img: PF + 'be-boi-vinpearl-wonderworld-phu-quoc_1729878282_1742371952.jpg.webp',
    title: 'Vui chơi giải trí',
    desc: 'Chuỗi công viên chủ đề, hồ bơi kỳ quan, niềm vui không giới hạn cho cả gia đình',
    href: '',
    q: 'Có những hoạt động vui chơi gì tại resort',
  },
  {
    size: '409',
    img: HOIHOP + '1003_1718871977.jpg',
    title: 'Hội họp và sự kiện',
    desc: 'Không gian sự kiện đa chức năng cùng thiết bị tối tân phục vụ mọi quy mô',
    href: '/meetings',
    q: '',
  },
  {
    size: '741',
    img: PF + 'resize 1920x492_1775190722.jpg',
    title: 'Golf',
    desc: 'TripNest Golf là thương hiệu sân golf tiêu chuẩn quốc tế, hàng đầu Việt Nam với hệ sinh thái nghỉ dưỡng, vui chơi đỉnh cao tại từng điểm đến',
    href: '',
    q: 'Thông tin sân golf tại resort TripNest',
  },
]

const ACTIVITY_CARDS = [
  { icon: '🏖️', title: 'Bãi biển & Hồ bơi',    desc: 'Tắm biển, nằm võng, thư giãn dưới bóng dừa xanh',             color: 'from-cyan-500 to-blue-600',     q: 'Các hoạt động bãi biển và hồ bơi tại resort' },
  { icon: '🧖', title: 'Spa & Wellness',          desc: 'Liệu pháp trị liệu cao cấp phục hồi tâm trí và thể xác',      color: 'from-rose-400 to-pink-600',     q: 'Dịch vụ spa và wellness tại resort' },
  { icon: '🍜', title: 'Ẩm thực',                desc: 'Nhà hàng đa phong cách từ Việt đến quốc tế, seafood tươi sống',color: 'from-orange-400 to-red-500',    q: 'Nhà hàng và ẩm thực tại resort' },
  { icon: '🤿', title: 'Thể thao dưới nước',     desc: 'Lặn biển, kéo dù, kayak, jet ski — phiêu lưu không giới hạn', color: 'from-teal-500 to-cyan-600',     q: 'Các môn thể thao dưới nước tại resort' },
  { icon: '🧘', title: 'Yoga & Thiền',           desc: 'Lớp yoga buổi sáng bên bãi biển, lấy lại cân bằng tâm thân',  color: 'from-purple-400 to-indigo-600', q: 'Hoạt động yoga và thiền tại resort' },
  { icon: '👨‍👩‍👧', title: 'Vui chơi cho trẻ em', desc: 'Kids club, hồ bơi riêng, lớp học nấu ăn mini — thiên đường của bé', color: 'from-yellow-400 to-orange-500', q: 'Hoạt động cho trẻ em tại resort' },
  { icon: '🏃', title: 'Team Building',           desc: 'Gắn kết đội nhóm qua thể thao, trò chơi tập thể, trải nghiệm thiên nhiên', color: 'from-green-500 to-teal-600', q: 'Chương trình team building tại resort' },
  { icon: '🎸', title: 'Show & Giải trí',         desc: 'Biểu diễn nghệ thuật, nhạc sống, lửa trại — đêm tuyệt vời không quên', color: 'from-fuchsia-500 to-purple-600', q: 'Chương trình giải trí và show diễn tại resort' },
]

// ─── Exp block — đúng cấu trúc Vinpearl ───────────────────────────────────────
// CSS gốc: flex wrap, justify-between
// item _741x500 → width: calc(741 * 100% / 1170)
// item _409x500 → width: calc(409 * 100% / 1170)
function ExpBlock() {
  return (
    <section className="exp-block pt-8 pb-2 overflow-hidden" style={{ background: '#FBF8F2' }}>
      <div className="max-w-[1170px] mx-auto px-4 sm:px-6">
        <h2
          className="text-3xl sm:text-[34px] font-medium mb-8"
          style={{ fontFamily: "'EB Garamond', serif", color: '#343A40', lineHeight: '44px' }}
        >
          Trải nghiệm hệ sinh thái TripNest
        </h2>

        {/* Flex wrap — 4 items, 2 per row */}
        <div className="exp-content flex flex-wrap justify-between gap-y-7">
          {EXP_ITEMS.map((item, i) => {
            const isBig   = item.size === '741'
            const aspect  = isBig ? 'aspect-[741/500]' : 'aspect-[409/500]'
            const widthSm = isBig ? 'sm:w-[calc(741*100%/1170)]' : 'sm:w-[calc(409*100%/1170)]'
            return (
              <div
                key={i}
                className={`exp-item w-full ${widthSm} cursor-pointer group`}
                onClick={() => {
                  if (item.q) {
                    window.dispatchEvent(new CustomEvent('tripnest:openchat', { detail: { msg: item.q } }))
                  } else if (item.href) {
                    window.location.href = item.href
                  }
                }}
              >
                {/* img-wrapper */}
                <div className={`img-wrapper overflow-hidden ${aspect} w-full`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.img}
                    alt={item.title}
                    loading="lazy"
                    width={isBig ? 741 : 409}
                    height={500}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>

                {/* info-wrapper — bên dưới ảnh, đúng như Vinpearl */}
                <div className="info-wrapper pt-5 pb-[18px] mb-10">
                  <h3
                    className="exp-item-tit text-[22px] sm:text-[26px] font-medium leading-[34px] mb-1 group-hover:text-[#E8952F] transition-colors"
                    style={{ fontFamily: "'EB Garamond', serif", color: '#353C46' }}
                  >
                    {item.title}
                  </h3>
                  <p className="exp-item-des text-sm leading-5 mb-5" style={{ color: '#616971' }}>
                    {item.desc}
                  </p>
                  <span className="exp-item-cta text-base font-semibold" style={{ color: '#E8952F' }}>
                    Khám phá →
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// ─── Activity grid ─────────────────────────────────────────────────────────────
function ActivityGrid() {
  return (
    <section className="py-12 bg-white">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2 text-center">Khám phá theo sở thích</h2>
        <p className="text-center text-sm text-gray-500 mb-8">
          Hỏi AI để nhận gợi ý hoạt động cá nhân hóa cho chuyến đi của bạn
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {ACTIVITY_CARDS.map((a, i) => (
            <button
              key={i}
              onClick={() => window.dispatchEvent(new CustomEvent('tripnest:openchat', { detail: { msg: a.q } }))}
              className="group text-left p-5 bg-white border border-gray-200 hover:border-primary-300 hover:shadow-md transition-all"
            >
              <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${a.color} flex items-center justify-center text-lg mb-3 group-hover:scale-110 transition-transform`}>
                {a.icon}
              </div>
              <h3 className="text-sm font-bold text-gray-900 mb-1 group-hover:text-primary-700 transition-colors">
                {a.title}
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed line-clamp-2">{a.desc}</p>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Page ──────────────────────────────────────────────────────────────────────
export default function TraiNghiemPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Hero banner — dùng <img> tag, không dùng CSS background (tránh lỗi đường dẫn tiếng Việt) */}
      <div className="relative overflow-hidden" style={{ marginTop: 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/banner-khach-san_1673594319.jpg.webp"
          alt="Trải nghiệm TripNest"
          width={1440}
          height={480}
          className="w-full object-cover"
          style={{ maxHeight: 420, minHeight: 280 }}
        />
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/30 to-black/60" />
        {/* Content */}
        <div className="absolute inset-0 flex items-end pb-10 sm:pb-14">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 w-full">
            {/* Push below navbar */}
            <p className="text-xs tracking-[0.25em] uppercase text-white/60 mb-3">TripNest</p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-3 leading-tight">
              Trải nghiệm <span className="italic font-light">đẳng cấp thế giới</span>
            </h1>
            <p className="text-white/75 text-sm max-w-lg leading-relaxed mb-6">
              Từ nghỉ dưỡng biển xanh, spa sang trọng, đến golf quốc tế và vui chơi không giới hạn
            </p>
            <button
              onClick={() => window.dispatchEvent(new CustomEvent('tripnest:openchat', { detail: { msg: 'Tư vấn trải nghiệm tại resort TripNest phù hợp với tôi' } }))}
              className="bg-primary-600 hover:bg-primary-700 text-white font-bold text-sm px-6 py-3 transition-colors"
            >
              Hỏi AI tư vấn trải nghiệm
            </button>
          </div>
        </div>
      </div>

      {/* Exp block — đúng cấu trúc Vinpearl */}
      <ExpBlock />

      {/* Activity grid */}
      <ActivityGrid />

      {/* AI CTA */}
      <div className="py-14 bg-gradient-to-br from-primary-900 to-primary-600">
        <div className="max-w-[560px] mx-auto px-4 text-center text-white">
          <p className="text-xs font-bold tracking-widest uppercase text-white/60 mb-3">AI Assistant</p>
          <h2 className="text-2xl font-bold mb-3">Thiết kế kỳ nghỉ theo ý bạn</h2>
          <p className="text-white/75 text-sm mb-6 leading-relaxed">
            Chia sẻ sở thích, AI sẽ đề xuất trải nghiệm hoàn hảo từ nghỉ dưỡng đến vui chơi cho cả gia đình
          </p>
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('tripnest:openchat', { detail: { msg: 'Thiết kế kỳ nghỉ cho tôi — tư vấn trải nghiệm và phòng nghỉ phù hợp' } }))}
            className="bg-white text-primary-800 font-bold text-sm px-8 py-3 hover:bg-primary-50 transition-colors"
          >
            Bắt đầu trò chuyện
          </button>
        </div>
      </div>

      <Footer />
    </div>
  )
}
