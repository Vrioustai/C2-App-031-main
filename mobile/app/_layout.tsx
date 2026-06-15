import { router, Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { ChatProvider } from '../lib/chat-context'
import { COLORS } from '../lib/config'
import { addResponseListener, initNotifications } from '../lib/notifications'

export default function RootLayout() {
  // Cấu hình notification + đăng ký xử lý khi chạm push "giá giảm" → mở tab Theo dõi.
  // Cả hai đều an toàn ở Expo Go (lazy-load + no-op remote bên trong helper).
  useEffect(() => {
    initNotifications()
    return addResponseListener(() => router.navigate('/alerts'))
  }, [])

  return (
    <ChatProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.navy },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '700' },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="booking" options={{ title: 'Đặt phòng' }} />
      </Stack>
    </ChatProvider>
  )
}
