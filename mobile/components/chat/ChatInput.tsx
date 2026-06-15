import { useEffect, useState } from 'react'
import { Keyboard, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { COLORS } from '../../lib/config'

interface ChatInputProps {
  onSend: (text: string) => void
  disabled: boolean
}

// Khi bàn phím đóng: chừa safe-area cho thanh điều hướng Android/home indicator iOS.
// Khi bàn phím mở: bàn phím đã che thanh điều hướng nên bỏ inset, tránh hở khoảng trống.
function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setVisible(true))
    const hide = Keyboard.addListener('keyboardDidHide', () => setVisible(false))
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])
  return visible
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [text, setText] = useState('')
  const insets = useSafeAreaInsets()
  const keyboardVisible = useKeyboardVisible()
  const bottomPad = keyboardVisible ? 8 : Math.max(8, insets.bottom + 4)

  const handleSend = () => {
    const trimmed = text.trim()
    if (!trimmed || disabled) return
    setText('')
    onSend(trimmed)
  }

  return (
    <View style={[styles.container, { paddingBottom: bottomPad }]}>
      <TextInput
        style={styles.input}
        value={text}
        onChangeText={setText}
        placeholder="Hỏi về phòng, giá, lịch trình..."
        placeholderTextColor={COLORS.textMuted}
        multiline
        maxLength={2000}
        onSubmitEditing={handleSend}
        submitBehavior="submit"
        returnKeyType="send"
      />
      <TouchableOpacity
        style={[styles.sendButton, (disabled || !text.trim()) && styles.sendButtonDisabled]}
        onPress={handleSend}
        disabled={disabled || !text.trim()}
        accessibilityLabel="Gửi tin nhắn"
      >
        <Text style={styles.sendIcon}>➤</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 8,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    backgroundColor: COLORS.background,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 14,
    color: COLORS.textDark,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.4,
  },
  sendIcon: {
    color: COLORS.gold,
    fontSize: 16,
  },
})
