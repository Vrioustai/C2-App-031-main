'use client'
import { formatVND } from '@/lib/utils'
import type { Package } from '@/lib/types'

interface PackagePanelProps {
  packages: Package[]
  adults: number
  children: number
}

function SavingsBadge({ savings, pct }: { savings: number; pct: number }) {
  if (!savings) return null
  return (
    <span className="inline-flex items-center gap-1 bg-red-50 text-red-600 text-xs font-bold px-2 py-0.5 rounded-full ring-1 ring-red-200 whitespace-nowrap">
      🔖 -{pct}% ({formatVND(savings)})
    </span>
  )
}

export function PackagePanel({ packages, adults, children }: PackagePanelProps) {
  const guestLabel = children > 0
    ? `${adults} người lớn · ${children} trẻ em`
    : `${adults} người lớn`

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 text-sm text-gray-500 flex-wrap">
        <span>👥 {guestLabel}</span>
        <span>·</span>
        <span className="font-medium text-gray-700">{packages.length} gói combo đề xuất</span>
      </div>

      {packages.map((pkg) => (
        <div key={pkg.id} className="border border-gray-200 rounded-2xl bg-white shadow-sm overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-primary-50 to-indigo-50 px-4 py-3 flex items-start justify-between gap-2">
            <h3 className="font-bold text-gray-900 text-sm leading-tight">{pkg.name}</h3>
            {(pkg.savings ?? 0) > 0 && (pkg.savings_pct ?? 0) > 0 ? (
              <SavingsBadge savings={pkg.savings!} pct={pkg.savings_pct!} />
            ) : null}
          </div>

          <div className="p-4 flex flex-col gap-3">
            {/* Description */}
            <p className="text-xs text-gray-500 leading-relaxed">{pkg.description}</p>

            {/* Includes list */}
            <ul className="space-y-1.5">
              {pkg.includes.map((item) => (
                <li key={item} className="flex items-start gap-1.5 text-xs text-gray-700">
                  <span className="text-emerald-500 mt-0.5 flex-none font-bold">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {/* Price row */}
            <div className="flex items-end justify-between pt-2 border-t border-gray-100">
              <div>
                {pkg.price > 0 ? (
                  <>
                    {(pkg.original_price ?? 0) > pkg.price && (
                      <p className="text-xs text-gray-400 line-through">{formatVND(pkg.original_price)}</p>
                    )}
                    <p className="font-bold text-gray-900 text-base">{formatVND(pkg.price)}</p>
                  </>
                ) : (
                  <p className="text-xs text-gray-500 italic">{pkg.price_note ?? 'Liên hệ để báo giá'}</p>
                )}
              </div>
              <p className="text-xs text-gray-400 text-right">{pkg.validity}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
