import Link from 'next/link'

const LINKS = {
  'Khám phá': [
    { label: 'Điểm đến', href: '/#destinations' },
    { label: 'Phòng & Suite', href: '/#rooms' },
    { label: 'Ưu đãi & Gói combo', href: '/#packages' },
  ],
  'Hỗ trợ': [
    { label: 'Chat với AI', href: '/chat' },
    { label: 'Chính sách hủy phòng', href: '/chat?q=Chính+sách+hủy+phòng+là+gì%3F' },
    { label: 'Check-in / Check-out', href: '/chat?q=Giờ+check-in+và+check-out+là+mấy+giờ%3F' },
  ],
}

export function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mb-10">
          {/* Brand */}
          <div>
            <Link href="/" className="flex items-center gap-2 text-white font-bold text-xl mb-3">
              <span className="text-2xl">🌊</span>
              <span>TripNest AI</span>
            </Link>
            <p className="text-sm leading-relaxed">
              AI trợ lý đặt phòng & tư vấn gói nghỉ dưỡng cá nhân hóa cho thị trường Việt Nam.
            </p>
          </div>

          {/* Links */}
          {Object.entries(LINKS).map(([title, links]) => (
            <div key={title}>
              <h4 className="text-white font-semibold text-sm mb-3">{title}</h4>
              <ul className="space-y-2">
                {links.map(link => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-sm hover:text-white transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
          <p>© 2026 TripNest AI. All rights reserved.</p>
          <p className="text-gray-600">
            Powered by{' '}
            <span className="text-gray-500">Claude AI · Next.js · FastAPI</span>
          </p>
        </div>
      </div>
    </footer>
  )
}
