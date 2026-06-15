'use client'

import type { RoomWithScore, Room } from '@/lib/types'
import { formatVND } from '@/lib/utils'

interface CompareTableProps {
  rooms: RoomWithScore[]
  onSelect: (room: Room) => void
}

export function CompareTable({ rooms, onSelect }: CompareTableProps) {
  const rows: Array<{ label: string; key: keyof RoomWithScore | 'action' }> = [
    { label: 'Điểm phù hợp', key: 'match_score' },
    { label: 'Giá/đêm', key: 'price_per_night' },
    { label: 'Tiện nghi', key: 'amenities' },
    { label: 'Bao gồm', key: 'included' },
    { label: '', key: 'action' },
  ]

  return (
    <div>
      <h2 className="text-base font-semibold text-gray-800 mb-3">So sánh phòng</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr>
              <th className="text-left py-2 pr-3 text-gray-500 font-medium w-28" />
              {rooms.map((r) => (
                <th key={r.id} className="text-left py-2 px-2 font-semibold text-gray-800 border-b border-gray-200">
                  {r.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ label, key }) => (
              <tr key={key} className="border-b border-gray-100 last:border-0">
                <td className="py-2 pr-3 text-gray-500 text-xs align-top">{label}</td>
                {rooms.map((r) => (
                  <td key={r.id} className="py-2 px-2 align-top text-gray-700">
                    {key === 'match_score' && (
                      <span className="font-bold text-green-600">{r.match_score}%</span>
                    )}
                    {key === 'price_per_night' && (
                      <span className="font-medium">{formatVND(r.price_per_night)}</span>
                    )}
                    {key === 'amenities' && (
                      <span className="text-xs">{(r.amenities ?? []).slice(0, 3).join(', ')}</span>
                    )}
                    {key === 'included' && (
                      <span className="text-xs">{(r.included ?? []).join(', ') || '—'}</span>
                    )}
                    {key === 'action' && (
                      <button
                        onClick={() => onSelect({
                          id: r.id, name: r.name, type: '',
                          capacity: { adults: 2, children: 0, max: 4 },
                          price_per_night: r.price_per_night,
                          amenities: r.amenities ?? [],
                          included: r.included ?? [],
                          description: '', tags: [],
                        })}
                        className="px-2 py-1 bg-primary-600 text-white text-xs rounded-lg hover:bg-primary-700 transition-colors"
                      >
                        Chọn
                      </button>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
