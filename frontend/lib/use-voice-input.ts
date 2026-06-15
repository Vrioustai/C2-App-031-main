'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export type VoiceStatus = 'idle' | 'listening' | 'unsupported'

export function useVoiceInput(onResult: (text: string) => void) {
  const [status, setStatus] = useState<VoiceStatus>('idle')
  const recRef = useRef<any>(null)
  const onResultRef = useRef(onResult)
  onResultRef.current = onResult

  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) {
      setStatus('unsupported')
      return
    }
    const rec = new SR()
    rec.lang = 'vi-VN'
    rec.continuous = false
    rec.interimResults = false

    rec.onresult = (e: any) => {
      const transcript: string = Array.from(e.results as any[])
        .map((r: any) => r[0].transcript)
        .join(' ')
        .trim()
      if (transcript) onResultRef.current(transcript)
    }
    rec.onend = () => setStatus('idle')
    rec.onerror = () => setStatus('idle')

    recRef.current = rec
  }, [])

  const toggle = useCallback(() => {
    const rec = recRef.current
    if (!rec) return
    if (status === 'listening') {
      rec.stop()
    } else {
      try {
        rec.start()
        setStatus('listening')
      } catch {
        setStatus('idle')
      }
    }
  }, [status])

  return { status, toggle }
}
