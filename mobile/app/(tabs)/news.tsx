import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { fetchNews } from '../../lib/api'
import { COLORS } from '../../lib/config'
import type { NewsArticle } from '../../lib/types'

const CATEGORIES = [
  { id: 'all', label: 'Tất cả' },
  { id: 'events', label: 'Sự kiện' },
  { id: 'tips', label: 'Mẹo hay' },
  { id: 'food', label: 'Ẩm thực' },
  { id: 'destination', label: 'Điểm đến' },
]

function ArticleCard({ article, onPress }: { article: NewsArticle; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      {article.cover_image ? (
        <Image source={{ uri: article.cover_image }} style={styles.cover} resizeMode="cover" />
      ) : (
        <View style={styles.coverPlaceholder}>
          <Text style={styles.coverEmoji}>🏖️</Text>
        </View>
      )}
      <View style={styles.cardBody}>
        <View style={styles.cardMeta}>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{article.category}</Text>
          </View>
          <Text style={styles.readTime}>{article.read_time} phút đọc</Text>
        </View>
        <Text style={styles.cardTitle} numberOfLines={2}>{article.title}</Text>
        <Text style={styles.cardExcerpt} numberOfLines={2}>{article.excerpt}</Text>
        <Text style={styles.publishedAt}>{formatDate(article.published_at)}</Text>
      </View>
    </TouchableOpacity>
  )
}

function ArticleModal({ article, onClose }: { article: NewsArticle; onClose: () => void }) {
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>← Quay lại</Text>
          </TouchableOpacity>
          <Text style={styles.readTimeHeader}>{article.read_time} phút đọc</Text>
        </View>
        <ScrollView contentContainerStyle={styles.modalContent}>
          {article.cover_image ? (
            <Image source={{ uri: article.cover_image }} style={styles.modalCover} resizeMode="cover" />
          ) : null}
          <View style={styles.modalBody}>
            <View style={styles.cardMeta}>
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryText}>{article.category}</Text>
              </View>
              <Text style={styles.publishedAt}>{formatDate(article.published_at)}</Text>
            </View>
            <Text style={styles.modalTitle}>{article.title}</Text>
            <Text style={styles.modalAuthor}>Bởi {article.author}</Text>
            <Text style={styles.modalBodyText}>{article.body}</Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  )
}

function formatDate(iso: string): string {
  try {
    const [y, m, d] = iso.split('-')
    return `${d}/${m}/${y}`
  } catch {
    return iso
  }
}

export default function NewsScreen() {
  const [category, setCategory] = useState('all')
  const [articles, setArticles] = useState<NewsArticle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<NewsArticle | null>(null)

  useEffect(() => {
    setLoading(true)
    setError('')
    fetchNews({ category, limit: 30 })
      .then(({ articles }) => setArticles(articles))
      .catch((e) => setError(e instanceof Error ? e.message : 'Không tải được tin tức'))
      .finally(() => setLoading(false))
  }, [category])

  return (
    <View style={styles.screen}>
      {/* Category filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterBar}
      >
        {CATEGORIES.map((c) => (
          <TouchableOpacity
            key={c.id}
            style={[styles.filterChip, category === c.id && styles.filterChipActive]}
            onPress={() => setCategory(c.id)}
          >
            <Text style={[styles.filterText, category === c.id && styles.filterTextActive]}>
              {c.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.navy} size="large" />
          <Text style={styles.loadingText}>Đang tải...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={articles}
          keyExtractor={(a) => a.id}
          renderItem={({ item }) => (
            <ArticleCard article={item} onPress={() => setSelected(item)} />
          )}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>Chưa có bài viết nào</Text>
            </View>
          }
        />
      )}

      {selected && <ArticleModal article={selected} onClose={() => setSelected(null)} />}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  filterBar: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  filterTextActive: {
    color: '#fff',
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
  /* Article card */
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  cover: {
    width: '100%',
    height: 160,
  },
  coverPlaceholder: {
    width: '100%',
    height: 120,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverEmoji: {
    fontSize: 40,
  },
  cardBody: {
    padding: 12,
    gap: 6,
  },
  cardMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryBadge: {
    backgroundColor: '#eff6ff',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1d4ed8',
    textTransform: 'capitalize',
  },
  readTime: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navy,
    lineHeight: 21,
  },
  cardExcerpt: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  publishedAt: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  /* Modal */
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: '#fff',
  },
  closeBtn: {
    paddingVertical: 4,
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.navy,
  },
  readTimeHeader: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  modalContent: {
    paddingBottom: 40,
  },
  modalCover: {
    width: '100%',
    height: 220,
  },
  modalBody: {
    padding: 20,
    gap: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.navy,
    lineHeight: 28,
  },
  modalAuthor: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  modalBodyText: {
    fontSize: 15,
    color: COLORS.textDark,
    lineHeight: 24,
  },
})
