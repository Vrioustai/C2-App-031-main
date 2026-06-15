import { StyleSheet, Text, View } from 'react-native'
import { COLORS } from '../../lib/config'

// Renderer tối giản cho output của agent: **bold**, heading ##/###, bullet "-"/"•",
// danh sách số "1.". Đủ cho text chat — không cần full markdown engine.

function renderInline(text: string, baseStyle: object, keyPrefix: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return (
    <Text style={baseStyle}>
      {parts.map((part, i) =>
        part.startsWith('**') && part.endsWith('**') ? (
          <Text key={`${keyPrefix}-${i}`} style={styles.bold}>
            {part.slice(2, -2)}
          </Text>
        ) : (
          part
        )
      )}
    </Text>
  )
}

interface MarkdownLiteProps {
  content: string
  color?: string
}

export function MarkdownLite({ content, color = COLORS.textDark }: MarkdownLiteProps) {
  const lines = content.split('\n')
  const baseStyle = [styles.text, { color }]

  return (
    <View style={styles.container}>
      {lines.map((line, i) => {
        const trimmed = line.trim()
        if (!trimmed) return <View key={i} style={styles.gap} />

        const heading = /^#{2,3}\s+(.*)$/.exec(trimmed)
        if (heading) {
          return (
            <Text key={i} style={[styles.heading, { color }]}>
              {heading[1].replace(/\*\*/g, '')}
            </Text>
          )
        }

        const bullet = /^[-•]\s+(.*)$/.exec(trimmed)
        if (bullet) {
          return (
            <View key={i} style={styles.bulletRow}>
              <Text style={[styles.bulletDot, { color }]}>•</Text>
              <View style={styles.bulletContent}>{renderInline(bullet[1], baseStyle, `b${i}`)}</View>
            </View>
          )
        }

        const numbered = /^(\d+)[.)]\s+(.*)$/.exec(trimmed)
        if (numbered) {
          return (
            <View key={i} style={styles.bulletRow}>
              <Text style={[styles.bulletDot, { color }]}>{numbered[1]}.</Text>
              <View style={styles.bulletContent}>{renderInline(numbered[2], baseStyle, `n${i}`)}</View>
            </View>
          )
        }

        return <View key={i}>{renderInline(trimmed, baseStyle, `l${i}`)}</View>
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    gap: 2,
  },
  text: {
    fontSize: 14,
    lineHeight: 21,
  },
  bold: {
    fontWeight: '700',
  },
  heading: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 6,
    marginBottom: 2,
  },
  bulletRow: {
    flexDirection: 'row',
    gap: 6,
    paddingLeft: 2,
  },
  bulletDot: {
    fontSize: 14,
    lineHeight: 21,
  },
  bulletContent: {
    flex: 1,
  },
  gap: {
    height: 6,
  },
})
