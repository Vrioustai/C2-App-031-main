import { router } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { PriceAlertModal } from '../../components/PriceAlertModal'
import { fetchPackages, fetchPromotions, fetchRooms } from '../../lib/api'
import { COLORS, formatVnd } from '../../lib/config'
import type { Package, Promotion, Room } from '../../lib/types'

type Section = 'rooms' | 'packages' | 'promos'

const SECTION_LABELS: Record<Section, string> = {
  rooms: '🏖️ Phòng',
  packages: '🎁 Gói combo',
  promos: '🏷️ Ưu đãi',
}

/* ── Room card ─────────────────────────────────────────────────────────────── */

function RoomCard({ room, onWatch }: { room: Room; onWatch: (room: Room) => void }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardName}>{room.name}</Text>
        <Text style={styles.cardPrice}>{formatVnd(room.price_per_night)}<Text style={styles.perNight}>/đêm</Text></Text>
      </View>

      {room.description ? (
        <Text style={styles.cardDesc} numberOfLines={2}>{room.description}</Text>
      ) : null}

      <View style={styles.metaRow}>
        <Text style={styles.metaText}>
          👥 {room.capacity.adults} người lớn{room.capacity.children > 0 ? ` · ${room.capacity.children} trẻ em` : ''}
        </Text>
        {room.location?.city ? <Text style={styles.metaText}>📍 {room.location.city}</Text> : null}
      </View>

      {room.amenities.length > 0 && (
        <View style={styles.tagRow}>
          {room.amenities.slice(0, 4).map((a) => (
            <View key={a} style={styles.tag}>
              <Text style={styles.tagText}>{a}</Text>
            </View>
          ))}
          {room.amenities.length > 4 && (
            <View style={styles.tag}>
              <Text style={styles.tagText}>+{room.amenities.length - 4}</Text>
            </View>
          )}
        </View>
      )}

      <View style={styles.ctaRow}>
        <TouchableOpacity style={styles.watchButton} onPress={() => onWatch(room)}>
          <Text style={styles.watchText}>🔔 Theo dõi giá</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.ctaButton, styles.ctaFlex]}
          onPress={() => router.push({ pathname: '/booking', params: { room: JSON.stringify(room) } })}
        >
          <Text style={styles.ctaText}>Đặt phòng</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

/* ── Package card ───────────────────────────────────────────────────────────── */

function PackageCard({ pkg }: { pkg: Package }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardName}>{pkg.name}</Text>
        <View style={styles.priceGroup}>
          {pkg.original_price > pkg.price && (
            <Text style={styles.originalPrice}>{formatVnd(pkg.original_price)}</Text>
          )}
          <Text style={styles.cardPrice}>{formatVnd(pkg.price)}</Text>
        </View>
      </View>

      {(pkg.savings_pct ?? 0) > 0 && (
        <View style={styles.savingsBadge}>
          <Text style={styles.savingsText}>Tiết kiệm {pkg.savings_pct}%</Text>
        </View>
      )}

      {pkg.description ? (
        <Text style={styles.cardDesc} numberOfLines={2}>{pkg.description}</Text>
      ) : null}

      {pkg.includes.length > 0 && (
        <View style={styles.includeList}>
          {pkg.includes.slice(0, 3).map((inc) => (
            <Text key={inc} style={styles.includeItem}>✓ {inc}</Text>
          ))}
          {pkg.includes.length > 3 && (
            <Text style={styles.includeItem}>+{pkg.includes.length - 3} dịch vụ khác</Text>
          )}
        </View>
      )}

      {pkg.validity ? (
        <Text style={styles.validity}>⏳ {pkg.validity}</Text>
      ) : null}
    </View>
  )
}

/* ── Promo card ─────────────────────────────────────────────────────────────── */

function PromoCard({ promo }: { promo: Promotion }) {
  return (
    <View style={[styles.card, styles.promoCard]}>
      <View style={styles.promoHeader}>
        <Text style={styles.promoCode}>{promo.promo_code}</Text>
        <Text style={styles.promoDiscount}>{promo.discount}</Text>
      </View>
      <Text style={styles.cardName}>{promo.name}</Text>
      <Text style={styles.cardDesc} numberOfLines={3}>{promo.conditions}</Text>
      <Text style={styles.validity}>Hết hạn: {promo.expires}</Text>
    </View>
  )
}

/* ── Main screen ────────────────────────────────────────────────────────────── */

export default function ExploreScreen() {
  const [section, setSection] = useState<Section>('rooms')
  const [search, setSearch] = useState('')
  const [alertRoom, setAlertRoom] = useState<Room | null>(null)

  const [rooms, setRooms] = useState<Room[]>([])
  const [packages, setPackages] = useState<Package[]>([])
  const [promos, setPromos] = useState<Promotion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    setError('')
    Promise.all([fetchRooms(), fetchPackages(), fetchPromotions()])
      .then(([r, p, pr]) => {
        setRooms(r)
        setPackages(p)
        setPromos(pr)
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Không tải được dữ liệu'))
      .finally(() => setLoading(false))
  }, [])

  const filteredRooms = useMemo(() => {
    if (!search.trim()) return rooms
    const q = search.toLowerCase()
    return rooms.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.location?.city?.toLowerCase().includes(q) ||
        r.type.toLowerCase().includes(q) ||
        r.amenities.some((a) => a.toLowerCase().includes(q))
    )
  }, [rooms, search])

  return (
    <View style={styles.screen}>
      {/* Section switcher */}
      <View style={styles.sectionBar}>
        {(Object.keys(SECTION_LABELS) as Section[]).map((s) => (
          <TouchableOpacity
            key={s}
            style={[styles.sectionBtn, section === s && styles.sectionBtnActive]}
            onPress={() => setSection(s)}
          >
            <Text style={[styles.sectionBtnText, section === s && styles.sectionBtnTextActive]}>
              {SECTION_LABELS[s]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Search — only on rooms */}
      {section === 'rooms' && (
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Tìm theo tên, thành phố, tiện ích..."
            placeholderTextColor={COLORS.textMuted}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.clearBtn}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.navy} size="large" />
          <Text style={styles.loadingText}>Đang tải...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : section === 'rooms' ? (
        <FlatList
          data={filteredRooms}
          keyExtractor={(r) => r.id}
          renderItem={({ item }) => <RoomCard room={item} onWatch={setAlertRoom} />}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>Không tìm thấy phòng phù hợp</Text>
            </View>
          }
        />
      ) : section === 'packages' ? (
        <FlatList
          data={packages}
          keyExtractor={(p) => p.id}
          renderItem={({ item }) => <PackageCard pkg={item} />}
          contentContainerStyle={styles.listContent}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.listContent}>
          {promos.map((p) => (
            <PromoCard key={p.id} promo={p} />
          ))}
        </ScrollView>
      )}

      {alertRoom && <PriceAlertModal room={alertRoom} onClose={() => setAlertRoom(null)} />}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  sectionBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  sectionBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 20,
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  sectionBtnActive: {
    backgroundColor: COLORS.navy,
  },
  sectionBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  sectionBtnTextActive: {
    color: '#fff',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 12,
    marginTop: 10,
    marginBottom: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  searchIcon: {
    fontSize: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textDark,
    paddingVertical: 0,
  },
  clearBtn: {
    fontSize: 13,
    color: COLORS.textMuted,
    paddingHorizontal: 4,
  },
  listContent: {
    padding: 12,
    gap: 12,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  errorText: {
    fontSize: 13,
    color: '#b91c1c',
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  /* Cards */
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  cardName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navy,
  },
  cardPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.gold,
  },
  perNight: {
    fontSize: 11,
    fontWeight: '400',
    color: COLORS.textMuted,
  },
  cardDesc: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 12,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    backgroundColor: '#f1f5f9',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagText: {
    fontSize: 11,
    color: COLORS.textDark,
  },
  ctaRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  ctaFlex: {
    flex: 1,
  },
  watchButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  watchText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navy,
  },
  ctaButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  ctaText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  /* Package */
  priceGroup: {
    alignItems: 'flex-end',
    gap: 2,
  },
  originalPrice: {
    fontSize: 11,
    color: COLORS.textMuted,
    textDecorationLine: 'line-through',
  },
  savingsBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#fef9c3',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  savingsText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400e',
  },
  includeList: {
    gap: 3,
  },
  includeItem: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  validity: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  /* Promo */
  promoCard: {
    borderColor: COLORS.gold,
  },
  promoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  promoCode: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navy,
    letterSpacing: 1,
  },
  promoDiscount: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.gold,
  },
})
