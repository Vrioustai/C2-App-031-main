'use client'

import Link from 'next/link'
import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'

type Tab = 'login' | 'register'

function LoginPageInner() {
  const params = useSearchParams()
  const [tab, setTab] = useState<Tab>('login')

  useEffect(() => {
    if (params.get('tab') === 'register') setTab('register')
  }, [params])

  return (
    <div className="min-h-screen flex">
      {/* ── Left: background image (ẩn trên mobile) ── */}
      <div className="hidden lg:block lg:flex-1 relative overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://picsum.photos/seed/vinpearl-login-resort/900/1080"
          alt="Vinpearl Resort"
          className="absolute inset-0 w-full h-full object-cover"
          onError={e => { (e.currentTarget as HTMLImageElement).src = 'https://picsum.photos/seed/resort-bg/900/1080' }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a1f3d]/60 to-transparent" />

        {/* Overlay text */}
        <div className="absolute bottom-16 left-12 max-w-sm">
          <div className="mb-4 inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-4 py-1.5">
            <span className="text-[#c9a84c] font-bold tracking-widest text-sm">VinClub</span>
          </div>
          <h2 className="text-3xl font-bold text-white mb-3 leading-snug">
            Kết nối giá trị –<br />trải nghiệm tinh hoa
          </h2>
          <p className="text-white/70 text-sm leading-relaxed">
            Tham gia hàng triệu thành viên đang tận hưởng đặc quyền độc quyền tại hệ sinh thái Vinpearl.
          </p>
          <div className="mt-6 flex items-center gap-6 text-white/60 text-xs">
            <span>✦ Ưu đãi độc quyền</span>
            <span>✦ Tích điểm VPoint</span>
            <span>✦ Miễn phí đăng ký</span>
          </div>
        </div>
      </div>

      {/* ── Right: form panel ── */}
      <div className="flex-1 lg:max-w-[480px] flex flex-col min-h-screen bg-white">
        {/* Top bar */}
        <div className="flex items-center justify-between px-8 py-5 border-b border-gray-100">
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/vp-logo-blue.svg" alt="Vinpearl" className="h-8 w-auto" />
          </Link>
          <Link
            href="/"
            className="text-xs text-gray-400 hover:text-gray-700 flex items-center gap-1 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Trang chủ
          </Link>
        </div>

        {/* Form area */}
        <div className="flex-1 flex flex-col justify-center px-8 py-10">
          {/* Tabs */}
          <div className="flex rounded-xl bg-gray-100 p-1 mb-8">
            <button
              onClick={() => setTab('login')}
              className={cn(
                'flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all',
                tab === 'login'
                  ? 'bg-white text-[#0a1f3d] shadow-sm'
                  : 'text-gray-500 hover:text-gray-700',
              )}
            >
              Đăng nhập
            </button>
            <button
              onClick={() => setTab('register')}
              className={cn(
                'flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all',
                tab === 'register'
                  ? 'bg-white text-[#0a1f3d] shadow-sm'
                  : 'text-gray-500 hover:text-gray-700',
              )}
            >
              Đăng ký
            </button>
          </div>

          {tab === 'login' ? <LoginForm /> : <RegisterForm onSuccess={() => setTab('login')} />}
        </div>

        {/* Footer note */}
        <p className="text-center text-xs text-gray-400 px-8 pb-8">
          Bằng cách tiếp tục, bạn đồng ý với{' '}
          <Link href="/vinclub/dieu-khoan" className="underline hover:text-gray-600">
            Điều khoản & Điều kiện
          </Link>{' '}
          và{' '}
          <Link href="/vinclub/chinh-sach" className="underline hover:text-gray-600">
            Chính sách quyền riêng tư
          </Link>{' '}
          của VinClub.
        </p>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginPageInner />
    </Suspense>
  )
}

// ─── Login Form ───────────────────────────────────────────────────────────────
function LoginForm() {
  const [phone, setPhone]       = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [showPw, setShowPw]     = useState(false)
  const [loading, setLoading]   = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setTimeout(() => setLoading(false), 1500)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Số điện thoại / Email
        </label>
        <input
          type="text"
          value={phone}
          onChange={e => setPhone(e.target.value)}
          placeholder="Nhập số điện thoại hoặc email"
          required
          className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#0a1f3d] focus:ring-2 focus:ring-[#0a1f3d]/10 transition-all"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-sm font-medium text-gray-700">Mật khẩu</label>
          <Link href="/login/forgot" className="text-xs text-[#c9a84c] hover:underline">
            Quên mật khẩu?
          </Link>
        </div>
        <div className="relative">
          <input
            type={showPw ? 'text' : 'password'}
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Nhập mật khẩu"
            required
            className="w-full px-4 py-3 pr-12 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#0a1f3d] focus:ring-2 focus:ring-[#0a1f3d]/10 transition-all"
          />
          <button
            type="button"
            onClick={() => setShowPw(!showPw)}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            {showPw ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          id="remember"
          type="checkbox"
          checked={remember}
          onChange={e => setRemember(e.target.checked)}
          className="w-4 h-4 rounded border-gray-300 accent-[#0a1f3d]"
        />
        <label htmlFor="remember" className="text-sm text-gray-600 cursor-pointer">
          Ghi nhớ đăng nhập
        </label>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3.5 font-bold text-sm rounded-xl transition-all disabled:opacity-70 text-white"
        style={{ backgroundColor: '#0a1f3d' }}
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Đang đăng nhập...
          </span>
        ) : 'Đăng nhập'}
      </button>

      {/* Divider */}
      <div className="relative flex items-center gap-3 my-2">
        <div className="flex-1 h-px bg-gray-200" />
        <span className="text-xs text-gray-400">hoặc đăng nhập với</span>
        <div className="flex-1 h-px bg-gray-200" />
      </div>

      {/* Social login */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          className="flex items-center justify-center gap-2 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Google
        </button>
        <button
          type="button"
          className="flex items-center justify-center gap-2 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <svg className="w-5 h-5 text-[#1877F2]" fill="currentColor" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
          </svg>
          Facebook
        </button>
      </div>
    </form>
  )
}

// ─── Register Form ─────────────────────────────────────────────────────────────
function RegisterForm({ onSuccess }: { onSuccess: () => void }) {
  const [fullName, setFullName]   = useState('')
  const [phone, setPhone]         = useState('')
  const [email, setEmail]         = useState('')
  const [password, setPassword]   = useState('')
  const [showPw, setShowPw]       = useState(false)
  const [agree, setAgree]         = useState(false)
  const [loading, setLoading]     = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!agree) return
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      onSuccess()
    }, 1500)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Họ và tên</label>
        <input
          type="text"
          value={fullName}
          onChange={e => setFullName(e.target.value)}
          placeholder="Nhập họ và tên đầy đủ"
          required
          className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#0a1f3d] focus:ring-2 focus:ring-[#0a1f3d]/10 transition-all"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Số điện thoại</label>
        <input
          type="tel"
          value={phone}
          onChange={e => setPhone(e.target.value)}
          placeholder="0xxxxxxxxx"
          required
          className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#0a1f3d] focus:ring-2 focus:ring-[#0a1f3d]/10 transition-all"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="example@email.com"
          required
          className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#0a1f3d] focus:ring-2 focus:ring-[#0a1f3d]/10 transition-all"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Mật khẩu</label>
        <div className="relative">
          <input
            type={showPw ? 'text' : 'password'}
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Tối thiểu 8 ký tự"
            required
            minLength={8}
            className="w-full px-4 py-3 pr-12 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#0a1f3d] focus:ring-2 focus:ring-[#0a1f3d]/10 transition-all"
          />
          <button
            type="button"
            onClick={() => setShowPw(!showPw)}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </button>
        </div>
      </div>

      <div className="flex items-start gap-2 pt-1">
        <input
          id="agree"
          type="checkbox"
          checked={agree}
          onChange={e => setAgree(e.target.checked)}
          className="w-4 h-4 mt-0.5 rounded border-gray-300 accent-[#0a1f3d]"
        />
        <label htmlFor="agree" className="text-xs text-gray-600 cursor-pointer leading-relaxed">
          Tôi đồng ý với{' '}
          <Link href="/vinclub/dieu-khoan" className="text-[#c9a84c] hover:underline">
            Điều khoản sử dụng
          </Link>{' '}
          và{' '}
          <Link href="/vinclub/chinh-sach" className="text-[#c9a84c] hover:underline">
            Chính sách quyền riêng tư
          </Link>{' '}
          của VinClub
        </label>
      </div>

      <button
        type="submit"
        disabled={loading || !agree}
        className="w-full py-3.5 font-bold text-sm rounded-xl transition-all disabled:opacity-60 text-white"
        style={{ backgroundColor: '#c9a84c' }}
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Đang đăng ký...
          </span>
        ) : 'Đăng ký VinClub miễn phí'}
      </button>
    </form>
  )
}
