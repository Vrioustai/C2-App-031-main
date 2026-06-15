'use client'

export function HeroSection() {
  return (
    <section className="relative h-[88vh] min-h-[540px] flex items-center justify-center overflow-hidden">
      {/* Background video */}
      <video
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
      >
        <source src="/hero.mp4" type="video/mp4" />
        <img
          src="https://picsum.photos/seed/danang-beach-resort/1920/1080"
          alt="TripNest Resort"
          className="absolute inset-0 w-full h-full object-cover"
        />
      </video>

      {/* Overlay — đủ tối (~35-40%) để text trắng nổi trên mọi vùng ảnh */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/35 to-black/60" />
      {/* Vignette quanh khối chữ giữa màn hình */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.30)_0%,transparent_65%)]" />

      {/* Content — căn trái, thu gọn */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 sm:px-10 pb-20">
        <div className="text-left text-white max-w-xl">
          <p className="text-[10px] sm:text-xs font-semibold tracking-[0.3em] uppercase text-white/70 mb-3">
            AI Resort Booking · Việt Nam
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-[1.15] mb-4 drop-shadow-lg">
            Nghỉ Dưỡng{' '}
            <span className="italic font-light text-primary-200">Đẳng Cấp</span>
            <br />
            Tại Việt Nam
          </h1>
          <p className="text-white/75 text-sm sm:text-base leading-relaxed">
            Tư vấn cá nhân hóa bởi AI · Đặt phòng trong 2 phút <br />Thanh toán VietQR tức thì
          </p>
        </div>
      </div>

    </section>
  )
}
