import * as Clipboard from 'expo-clipboard'
import { useEffect, useRef, useState } from 'react'
import { Linking, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { COLORS } from '../../lib/config'
import type { ItinerarySource } from '../../lib/types'

interface ItineraryCardProps {
  city: string
  days: number
  adults: number
  children: number
  sources: ItinerarySource[]
  itineraryText?: string
}

function buildGuestLabel(adults: number, children: number): string {
  if (adults === 2 && children === 0) return 'Cặp đôi'
  if (children > 0) return `Gia đình ${adults + children} người`
  if (adults > 2) return `Nhóm ${adults} người`
  return `${adults} người`
}

export function ItineraryCard({ city, days, adults, children, sources, itineraryText }: ItineraryCardProps) {
  const guestLabel = buildGuestLabel(adults, children)
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Dọn timer nếu unmount trong 2s (vd cuộn làm bubble bị ảo hoá khỏi FlatList).
  useEffect(() => () => {
    if (copyTimer.current) clearTimeout(copyTimer.current)
  }, [])

  function buildShareText(): string {
    const header = `🗺️ Lịch trình ${city} ${days} ngày — ${guestLabel}\n${'─'.repeat(30)}\n\n`
    const body = itineraryText || `Lịch trình ${city} ${days} ngày cho ${guestLabel}`
    return `${header}${body}\n\n${'─'.repeat(30)}\n✈️ Đặt phòng tại TripNest AI`
  }

  async function handleCopy() {
    try {
      await Clipboard.setStringAsync(buildShareText())
      setCopied(true)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard hiếm khi lỗi — bỏ qua
    }
  }

  async function handleShare() {
    try {
      await Share.share({ message: buildShareText(), title: `Lịch trình ${city} ${days} ngày` })
    } catch {
      // user hủy share — bỏ qua
    }
  }

  function openSource(url: string) {
    if (/^https?:\/\//i.test(url)) Linking.openURL(url).catch(() => {})
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.headerIcon}>🗺️</Text>
        <View style={styles.headerText}>
          <Text style={styles.title}>Lịch trình {city}</Text>
          <Text style={styles.subtitle}>{days} ngày · {guestLabel}</Text>
        </View>
      </View>

      <View style={styles.chipRow}>
        <Chip label={`📍 ${city}`} />
        <Chip label={`🌙 ${days} ngày`} />
        {adults > 0 && <Chip label={`👤 ${adults} người lớn`} />}
        {children > 0 && <Chip label={`👶 ${children} trẻ em`} />}
        {children > 0 && <Chip label="✅ Thân thiện trẻ em" accent />}
      </View>

      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
          <Text style={styles.actionText}>{copied ? '✓ Đã sao chép!' : '📋 Sao chép'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
          <Text style={styles.actionText}>📤 Chia sẻ</Text>
        </TouchableOpacity>
      </View>

      {sources.length > 0 && (
        <View style={styles.sources}>
          <Text style={styles.sourcesLabel}>NGUỒN THAM KHẢO TỪ WEB</Text>
          {sources.map((src, i) => (
            <TouchableOpacity key={i} style={styles.sourceCard} onPress={() => openSource(src.url)}>
              <Text style={styles.sourceTitle} numberOfLines={1}>{src.title || src.url}</Text>
              {src.snippet ? (
                <Text style={styles.sourceSnippet} numberOfLines={2}>{src.snippet}</Text>
              ) : null}
              <Text style={styles.sourceUrl} numberOfLines={1}>{src.url}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  )
}

function Chip({ label, accent }: { label: string; accent?: boolean }) {
  return (
    <View style={[styles.chip, accent && styles.chipAccent]}>
      <Text style={[styles.chipText, accent && styles.chipTextAccent]}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 12,
    marginTop: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIcon: {
    fontSize: 26,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navy,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipAccent: {
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  chipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  chipTextAccent: {
    color: '#047857',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  sources: {
    gap: 8,
  },
  sourcesLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.8,
  },
  sourceCard: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 10,
    gap: 3,
  },
  sourceTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  sourceSnippet: {
    fontSize: 11,
    color: COLORS.textMuted,
    lineHeight: 16,
  },
  sourceUrl: {
    fontSize: 11,
    color: '#0d9488',
  },
})
