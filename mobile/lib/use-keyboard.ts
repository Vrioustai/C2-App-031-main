import { useEffect, useState } from 'react'
import { Keyboard, Platform } from 'react-native'

// KeyboardAvoidingView không hoạt động ổn với edge-to-edge Android (SDK 56):
// window không resize nên behavior="padding" không có gì để bù. Tự nghe sự kiện
// bàn phím và trả về chiều cao thật — screen tự padding bằng đúng con số này.
export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0)

  useEffect(() => {
    // iOS có willShow (mượt hơn vì bắn trước animation), Android chỉ có didShow
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'
    const show = Keyboard.addListener(showEvent, (e) => setHeight(e.endCoordinates.height))
    const hide = Keyboard.addListener(hideEvent, () => setHeight(0))
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])

  return height
}
