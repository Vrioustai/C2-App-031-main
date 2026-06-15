'use client'

import Link from 'next/link'
import { openFloatingChat } from '@/components/Home/Navbar'

const QUICK_PROMPTS = [
  { label: '💑 Phòng cho cặp đôi',   q: 'Tôi muốn đặt phòng cho 2 người, không gian lãng mạn, có view biển' },
  { label: '👨‍👩‍👧‍👦 Nghỉ dưỡng gia đình', q: 'Tôi cần phòng cho gia đình 2 người lớn và 2 trẻ em' },
  { label: '💰 Tư vấn ngân sách',    q: 'Ngân sách của tôi là 3 triệu mỗi đêm, có phòng nào phù hợp?' },
  { label: '🌙 Honeymoon',           q: 'Tôi muốn đặt phòng honeymoon đặc biệt, cần tư vấn' },
]

export function AiCtaSection() {
  return (
    // Nền xanh dương rất nhạt — tách biệt thị giác với các section trắng/xám quanh nó
    <section id="packages" className="py-20 bg-[#edf3fa]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        {/* Widget card tương tác */}
        <div className="relative overflow-hidden bg-white rounded-3xl shadow-xl ring-1 ring-blue-100 px-6 sm:px-12 py-12 text-center">
          {/* Accent trang trí góc */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-[#c9a84c]/10 rounded-full -translate-y-1/2 translate-x-1/3 blur-2xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-40 h-40 bg-blue-100/60 rounded-full translate-y-1/3 -translate-x-1/4 blur-2xl pointer-events-none" />

          <div className="relative z-10">
            {/* Avatar bot */}
            <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-[#0a1f3d] flex items-center justify-center text-3xl shadow-lg">
              🤖
            </div>

            <p className="text-[11px] tracking-[0.3em] uppercase text-[#c9a84c] font-bold mb-2">
              Trợ lý AI cá nhân
            </p>
            <h2
              className="text-3xl sm:text-4xl font-bold text-[#0a1f3d] mb-4"
              style={{ fontFamily: 'EB Garamond, Georgia, serif' }}
            >
              Không biết chọn phòng nào?
            </h2>
            <p className="text-gray-500 text-base sm:text-lg mb-8 max-w-xl mx-auto leading-relaxed">
              TripNest AI hỏi nhu cầu và gợi ý phòng phù hợp nhất trong 2 phút —
              cá nhân hóa theo ngân sách, số người và sở thích của bạn.
            </p>

            {/* Quick prompt chips — mở widget chat */}
            <div className="flex flex-wrap justify-center gap-2 mb-8">
              {QUICK_PROMPTS.map(p => (
                <button
                  key={p.label}
                  onClick={() => openFloatingChat(p.q)}
                  className="text-sm bg-blue-50 hover:bg-blue-100 text-[#0a1f3d] border border-blue-100 hover:border-blue-200 rounded-full px-4 py-2 font-medium transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <Link
              href="/chat"
              className="inline-block bg-[#c9a84c] hover:bg-[#b8943d] text-white font-bold px-10 py-4 rounded-2xl text-lg active:scale-[0.98] transition-all shadow-lg shadow-[#c9a84c]/30"
            >
              Chat với AI ngay
            </Link>
            <p className="text-gray-400 text-sm mt-4">
              Miễn phí · Không cần đăng ký · Phản hồi ngay lập tức
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
