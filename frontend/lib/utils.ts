import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount)
}

// Icon trực quan cho amenity/included — match cả tiếng Việt lẫn English
export function amenityIcon(amenity: string): string {
  const s = amenity.toLowerCase()
  if (s.includes('giường') || s.includes('bed')) return '🛏️'
  if (s.includes('biển') || s.includes('ocean') || s.includes('sea')) return '🌊'
  if (s.includes('vườn') || s.includes('garden')) return '🌿'
  if (s.includes('view') || s.includes('hướng')) return '🌅'
  if (s.includes('ăn sáng') || s.includes('breakfast') || s.includes('buffet')) return '☕'
  if (s.includes('hồ bơi') || s.includes('pool') || s.includes('bể bơi')) return '🏊'
  if (s.includes('wifi') || s.includes('internet')) return '📶'
  if (s.includes('bồn tắm') || s.includes('jacuzzi') || s.includes('bathtub')) return '🛁'
  if (s.includes('ban công') || s.includes('balcony')) return '🪟'
  if (s.includes('minibar') || s.includes('quầy bar')) return '🍹'
  if (s.includes('gym') || s.includes('fitness')) return '💪'
  if (s.includes('spa') || s.includes('massage')) return '💆'
  if (s.includes('đưa đón') || s.includes('shuttle') || s.includes('sân bay')) return '🚐'
  if (s.includes('bbq') || s.includes('nướng')) return '🍖'
  if (s.includes('bếp') || s.includes('kitchen')) return '🍳'
  if (s.includes('trẻ em') || s.includes('kids')) return '🧸'
  return '✨'
}

// Màu nền pastel xoay vòng cho amenity badges
const PASTEL_BADGES = [
  'bg-sky-50 text-sky-700 border-sky-100',
  'bg-emerald-50 text-emerald-700 border-emerald-100',
  'bg-amber-50 text-amber-700 border-amber-100',
  'bg-rose-50 text-rose-700 border-rose-100',
  'bg-violet-50 text-violet-700 border-violet-100',
]

export function pastelBadgeClass(index: number): string {
  return PASTEL_BADGES[index % PASTEL_BADGES.length]
}
