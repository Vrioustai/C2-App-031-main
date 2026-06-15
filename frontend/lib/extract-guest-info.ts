import type { Message } from 'ai'

export interface GuestInfo {
  guest_name?:  string
  guest_phone?: string
  guest_email?: string
}

// [L] = Latin + Vietnamese Unicode range (U+00C0–U+1EFF) — avoids \p{} which needs 'u' flag + ES2018 target
const L = 'a-zA-Z\\u00C0-\\u1EFF'

// "tên tôi là X" / "tôi tên là X" / "gọi tôi là X" (also unaccented variants)
const NAME_EXPLICIT_RE = new RegExp(
  '(?:(?:tên|ten)\\s+(?:tôi|toi|mình|minh)|(?:tôi|toi|mình|minh)\\s+(?:tên|ten)|(?:gọi|goi)\\s+(?:tôi|toi|mình|minh))\\s+(?:là|la)\\s+([' + L + '][' + L + '\\s]{1,38}?)(?:\\s*[,.\\n]|$)',
  'i'
)

// "tôi là Minh" / "tôi là Nguyễn Văn A" — requires Capitalized first letter
const IAM_RE = new RegExp(
  '(?:tôi|toi)\\s+(?:là|la)\\s+(?:(?:anh|chị|chi|em)\\s+)?([A-Z\\u00C0-\\u1EFF][a-z\\u00C0-\\u1EFF]{1,19}(?:\\s+[A-Z\\u00C0-\\u1EFF][a-z\\u00C0-\\u1EFF]{1,19})*)',
  'i'
)

// Vietnamese mobile: 0[3-9]xxxxxxxx or +84[3-9]xxxxxxxx
const PHONE_RE = /(?:số\s*(?:điện\s*thoại|đt|dt|phone|sdt)\s*[:là]?\s*)?(\+?(?:84|0)[3-9][0-9]{8})\b/i

const EMAIL_RE = /\b([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})\b/

// Trailing filler words to strip after name extraction
const TRAILING_FILLERS = /\s+(?:nhé|nha|ha|ạ|ơi|thôi|nào|đây|nhỉ|đó)\s*$/i

// Words that are never person names
const NON_NAMES = new Set([
  'toi', 'ho', 'mot', 'hai', 'ba', 'bon', 'bay', 'tam', 'chin', 'muoi',
  'khach', 'ban', 'anh', 'chi', 'em', 'the', 'va', 'co',
])

export function extractGuestInfo(messages: Message[]): GuestInfo {
  const userTexts = messages.filter((m) => m.role === 'user').map((m) => m.content)
  if (!userTexts.length) return {}

  const combined = userTexts.join('\n')
  const info: GuestInfo = {}

  // Phone — most reliable
  const phoneMatch = combined.match(PHONE_RE)
  if (phoneMatch) {
    let phone = phoneMatch[1].replace(/\s/g, '')
    if (phone.startsWith('+84')) phone = '0' + phone.slice(3)
    info.guest_phone = phone
  }

  // Email
  const emailMatch = combined.match(EMAIL_RE)
  if (emailMatch) info.guest_email = emailMatch[1]

  // Name — try explicit pattern first, then looser IAM pattern
  const nameMatch = NAME_EXPLICIT_RE.exec(combined) ?? IAM_RE.exec(combined)
  if (nameMatch) {
    const raw = nameMatch[1]
      .trim()
      .replace(TRAILING_FILLERS, '')
      .replace(/\s{2,}/g, ' ')
      .trim()
    const words = raw.split(/\s+/)
    const valid =
      words.length >= 1 &&
      words.length <= 5 &&
      words.every((w) => !NON_NAMES.has(w.toLowerCase()))
    if (valid && raw.length >= 2) info.guest_name = raw
  }

  return info
}
