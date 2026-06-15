import { Suspense } from 'react'
import { AppLayout } from '@/components/Layout/AppLayout'
import { ErrorBoundary } from '@/components/Layout/ErrorBoundary'

export const metadata = {
  title: 'Chat AI — TripNest',
  description: 'Tư vấn đặt phòng nghỉ dưỡng với AI',
}

export default function ChatPage() {
  return (
    <ErrorBoundary>
      <Suspense>
        <AppLayout />
      </Suspense>
    </ErrorBoundary>
  )
}
