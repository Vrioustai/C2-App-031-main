import { createContext, useContext, type ReactNode } from 'react'
import { useChat, type UseChatResult } from './use-chat'

// Chat state sống ở root layout để màn booking (push lên trên chat) vẫn gửi được
// tin nhắn về cùng session — vd sentinel __PAYMENT_SUCCESS__ kích hoạt itinerary.
const ChatContext = createContext<UseChatResult | null>(null)

export function ChatProvider({ children }: { children: ReactNode }) {
  const chat = useChat()
  return <ChatContext.Provider value={chat}>{children}</ChatContext.Provider>
}

export function useChatContext(): UseChatResult {
  const ctx = useContext(ChatContext)
  if (!ctx) throw new Error('useChatContext phải dùng bên trong ChatProvider')
  return ctx
}
