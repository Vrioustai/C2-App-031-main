import type { Message } from 'ai/react'

// ── Topic detectors ──────────────────────────────────────────────────────────

function userText(messages: Message[]): string {
  return messages
    .filter(m => m.role === 'user')
    .map(m => m.content.toLowerCase())
    .join('\n')
}

function hasAnswered(ut: string, topic: 'budget' | 'date' | 'location' | 'priority' | 'room_type' | 'nights'): boolean {
  switch (topic) {
    case 'budget':
      return /triệu|tr\/đêm|tr đêm|\d\s*(triệu|tr)\b|dưới \d|trên \d|tầm \d|khoảng \d/.test(ut)
    case 'date':
      return /\d{1,2}\/\d{1,2}|\d{4}-\d{2}-\d{2}|tháng [0-9]|tuần (này|tới|sau|trước)|hôm nay|ngày mai|weekend|cuối tuần|chưa xác định|chưa biết|chưa chọn/.test(ut)
    case 'location':
      return /đà nẵng|nha trang|phú quốc|hội an|huế|đà lạt|hà nội|sài gòn|tp\.?hcm/.test(ut)
    case 'priority':
      return /hồ bơi|pool|view biển|ocean|biển đẹp|không gian rộng|riêng tư|lãng mạn|gia đình|trẻ em|trẻ nhỏ|giá tốt|rẻ/.test(ut)
    case 'room_type':
      return /villa|suite|family|gia đình|deluxe|standard|superior|honeymoon|presidential|hồ bơi riêng/.test(ut)
    case 'nights':
      return /\d+\s*đêm|một đêm|hai đêm|ba đêm|qua đêm/.test(ut)
  }
}

// ── Chip catalogue ────────────────────────────────────────────────────────────

const CHIPS: Record<string, string[]> = {
  budget:    ['Dưới 2 triệu/đêm', '2–4 triệu/đêm', 'Trên 4 triệu/đêm'],
  date:      ['Tuần này', 'Tháng 7/2026', 'Tháng 8/2026', 'Chưa xác định'],
  nights:    ['1 đêm', '2 đêm', '3 đêm', 'Nhiều hơn 3 đêm'],
  priority:  ['Hồ bơi cho bé', 'View biển đẹp', 'Không gian rộng', 'Giá tốt nhất'],
  room_type: ['Phòng gia đình', 'Suite cao cấp', 'Villa hồ bơi riêng', 'Standard tiết kiệm'],
  bed:       ['2 giường đơn', '1 giường đôi lớn', 'Giường tầng cho bé'],
  location:  ['Đà Nẵng', 'Nha Trang', 'Phú Quốc', 'Hội An'],
  age:       ['Dưới 6 tuổi', '6–12 tuổi', 'Trên 12 tuổi'],
  confirm:   ['Xác nhận đặt phòng', 'Xem phòng khác'],
  post_rec:  ['Đặt phòng này', 'So sánh phòng khác', 'Hỏi thêm về phòng'],
  package:   ['Chọn gói này', 'Đặt lẻ không kèm gói', 'Hỏi thêm về gói'],
  itinerary: ['Đặt phòng theo lịch trình này', 'Điều chỉnh lịch trình', 'Gợi ý thêm hoạt động'],
  extras:    ['Thêm tour du lịch', 'Đặt airport transfer', 'Chưa cần thêm gì'],
}

// AI đã trả kết quả phòng cụ thể chưa? Yêu cầu mảng rooms KHÔNG rỗng —
// backend luôn emit data block kể cả khi tìm thấy 0 phòng ("rooms": []).
function hasRoomResults(rawAiContent: string): boolean {
  return /"rooms"\s*:\s*\[\s*\{/.test(rawAiContent)
}

// ── Main function ─────────────────────────────────────────────────────────────

export function getQuickReplies(messages: Message[]): string[] {
  const lastAi = messages.filter(m => m.role === 'assistant').at(-1)?.content ?? ''
  const t = lastAi.toLowerCase()
  const ut = userText(messages)

  // ── Booking summary đang chờ xác nhận → luôn là chips confirm
  if (/"booking_ready"\s*:/.test(lastAi)) return CHIPS.confirm
  if (t.includes('xác nhận') || t.includes('tiến hành đặt')) return CHIPS.confirm

  // ── Giai đoạn SAU đề xuất: chỉ hiện nút hành động sâu khi đã có kết quả
  // thực sự (JSON data block) — không dựa vào từ khoá chung chung như "gợi ý"
  // vì bot cũng dùng các từ đó trong lúc khảo sát nhu cầu.
  if (hasRoomResults(lastAi)) return CHIPS.post_rec
  if (/"(packages_context|combo_context)"\s*:/.test(lastAi)) return CHIPS.package
  if (/"itinerary_context"\s*:/.test(lastAi)) return CHIPS.itinerary

  // Upsell sau booking
  if (t.includes('thêm dịch vụ') || t.includes('đưa đón sân bay')) {
    return CHIPS.extras
  }

  // ── Giai đoạn khảo sát: chips trả lời nhanh cho đúng câu bot đang hỏi ──────

  // Số đêm — chỉ khi chưa answered
  if ((t.includes('bao nhiêu đêm') || t.includes('mấy đêm') || t.includes('số đêm')) && !hasAnswered(ut, 'nights')) {
    return CHIPS.nights
  }

  // Tuổi trẻ em
  if ((t.includes('tuổi') || t.includes('độ tuổi')) && (t.includes('trẻ em') || t.includes('bé'))) {
    return CHIPS.age
  }

  // Loại giường
  if (t.includes('giường') && (t.includes('mấy') || t.includes('bao nhiêu') || t.includes('loại'))) {
    return CHIPS.bed
  }

  // Địa điểm — chỉ khi chưa answered
  if ((t.includes('điểm đến') || t.includes('địa điểm') || t.includes('thành phố')) && !hasAnswered(ut, 'location')) {
    return CHIPS.location
  }

  // Ngân sách — chỉ khi chưa answered
  if ((t.includes('ngân sách') || t.includes('budget') || t.includes('chi phí') || t.includes('tầm giá')) && !hasAnswered(ut, 'budget')) {
    return CHIPS.budget
  }

  // Ngày check-in — chỉ khi chưa answered
  if ((t.includes('check-in') || t.includes('ngày đi') || t.includes('thời gian')) && !hasAnswered(ut, 'date')) {
    return CHIPS.date
  }

  // Loại phòng — chỉ khi chưa answered
  if ((t.includes('loại phòng') || t.includes('phòng nào') || t.includes('chọn phòng')) && !hasAnswered(ut, 'room_type')) {
    return CHIPS.room_type
  }

  // Ưu tiên — chỉ khi chưa answered
  if ((t.includes('ưu tiên') || t.includes('quan trọng') || (t.includes('muốn') && t.includes('gì'))) && !hasAnswered(ut, 'priority')) {
    return CHIPS.priority
  }

  return []
}
