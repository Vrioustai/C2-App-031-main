import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin', 'latin-ext'] })

export const metadata: Metadata = {
  title: 'TripNest AI — Tư Vấn Đặt Phòng Thông Minh',
  description: 'AI trợ lý đặt phòng & tư vấn gói nghỉ dưỡng cá nhân hóa cho thị trường Việt Nam',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
