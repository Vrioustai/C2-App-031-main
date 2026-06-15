'use client'

import Image from 'next/image'

const DESTINATIONS = [
  {
    name: 'Đà Nẵng',
    tagline: 'Thành phố biển năng động',
    seed: 'danang-city',
    span: 'col-span-2 row-span-2',
  },
  {
    name: 'Hội An',
    tagline: 'Di sản văn hóa thế giới',
    seed: 'hoian-lantern',
    span: '',
  },
  {
    name: 'Phú Quốc',
    tagline: 'Đảo ngọc thiên đường',
    seed: 'phuquoc-island',
    span: '',
  },
  {
    name: 'Nha Trang',
    tagline: 'Vịnh biển xanh ngọc',
    seed: 'nhatrang-beach',
    span: '',
  },
  {
    name: 'Đà Lạt',
    tagline: 'Thành phố ngàn hoa',
    seed: 'dalat-flower',
    span: '',
  },
  {
    name: 'Hạ Long',
    tagline: 'Di sản thiên nhiên thế giới',
    seed: 'halong-bay-karst',
    span: '',
  },
  {
    name: 'Phan Thiết',
    tagline: 'Cồn cát & kite-surfing',
    seed: 'muine-sand-dunes',
    span: '',
  },
]

export function DestinationsSection() {
  return (
    <section id="destinations" className="py-16 max-w-7xl mx-auto px-4 sm:px-6">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Điểm Đến Nổi Bật</h2>
        <p className="text-gray-500">Khám phá những thiên đường nghỉ dưỡng hàng đầu Việt Nam</p>
      </div>

      {/* Grid: large card left + 4 small cards right */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 auto-rows-[200px]">
        {DESTINATIONS.map((dest, i) => (
          <div
            key={dest.name}
            role="button"
            tabIndex={0}
            onClick={() => window.dispatchEvent(new CustomEvent('tripnest:openchat', { detail: { msg: `Tôi muốn đặt phòng ở ${dest.name}` } }))}
            onKeyDown={e => e.key === 'Enter' && window.dispatchEvent(new CustomEvent('tripnest:openchat', { detail: { msg: `Tôi muốn đặt phòng ở ${dest.name}` } }))}
            className={`group relative rounded-2xl overflow-hidden cursor-pointer ${
              i === 0 ? 'col-span-2 row-span-2' : ''
            }`}
          >
            <Image
              src={`https://picsum.photos/seed/${dest.seed}/600/400`}
              alt={dest.name}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
              <p className="font-bold text-lg sm:text-xl leading-tight">{dest.name}</p>
              <p className="text-xs sm:text-sm text-white/80 mt-0.5">{dest.tagline}</p>
            </div>
            {/* Hover overlay */}
            <div className="absolute inset-0 bg-primary-600/0 group-hover:bg-primary-600/20 transition-colors duration-300" />
          </div>
        ))}
      </div>
    </section>
  )
}
