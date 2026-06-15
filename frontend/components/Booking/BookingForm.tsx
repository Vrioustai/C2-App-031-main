'use client'

import { useState, useEffect, FormEvent } from 'react'
import type { Room, ContentView } from '@/lib/types'
import { formatVND } from '@/lib/utils'
import { createBooking, createVietQR } from '@/lib/api'

export interface SavedFormData {
  guest_name: string
  guest_phone: string
  guest_email: string
  checkin: string
  checkout: string
  adults: number
  children: number
  special_req: string
}

interface BookingFormProps {
  room: Room
  sessionId: string | null
  onViewChange: (view: ContentView) => void
  onBack?: () => void
  initialData?: Partial<SavedFormData>
  onFormChange?: (data: SavedFormData) => void
}

const PHONE_RE = /^(\+84|0)[0-9]{9,10}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const STEPS = ['Thông tin', 'Ngày & khách', 'Xác nhận']

export function BookingForm({
  room,
  sessionId,
  onViewChange,
  onBack,
  initialData,
  onFormChange,
}: BookingFormProps) {
  const today = new Date().toISOString().split('T')[0]
  const [step, setStep] = useState<0 | 1 | 2>(0)

  const [form, setForm] = useState<SavedFormData>({
    guest_name:  initialData?.guest_name  ?? '',
    guest_phone: initialData?.guest_phone ?? '',
    guest_email: initialData?.guest_email ?? '',
    checkin:     initialData?.checkin     ?? today,
    checkout:    initialData?.checkout    ?? '',
    adults:      initialData?.adults      ?? 2,
    children:    initialData?.children    ?? 0,
    special_req: initialData?.special_req ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')

  // Bubble form changes up so AppLayout can persist them
  useEffect(() => { onFormChange?.(form) }, [form]) // eslint-disable-line react-hooks/exhaustive-deps

  // Sync auto-extracted guest info from chat (only fills empty fields, never overwrites manual input)
  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      ...(initialData?.guest_name  && !prev.guest_name  ? { guest_name:  initialData.guest_name  } : {}),
      ...(initialData?.guest_phone && !prev.guest_phone ? { guest_phone: initialData.guest_phone } : {}),
      ...(initialData?.guest_email && !prev.guest_email ? { guest_email: initialData.guest_email } : {}),
    }))
  }, [initialData?.guest_name, initialData?.guest_phone, initialData?.guest_email]) // eslint-disable-line react-hooks/exhaustive-deps

  function setField(field: keyof SavedFormData, value: string | number) {
    setForm((f) => ({ ...f, [field]: value }))
    setErrors((e) => ({ ...e, [field]: '' }))
  }

  function calcNights() {
    if (!form.checkin || !form.checkout) return 0
    return Math.max(0, Math.round(
      (new Date(form.checkout).getTime() - new Date(form.checkin).getTime()) / 86_400_000
    ))
  }

  // Per-step validation
  function validateStep(s: number): Record<string, string> {
    const e: Record<string, string> = {}
    if (s === 0) {
      if (form.guest_name.trim().length < 2) e.guest_name = 'Vui lòng nhập họ tên đầy đủ'
      if (!PHONE_RE.test(form.guest_phone))  e.guest_phone = 'SĐT không hợp lệ (VD: 0901234567)'
      if (!EMAIL_RE.test(form.guest_email))  e.guest_email = 'Email không hợp lệ'
    }
    if (s === 1) {
      if (!form.checkin) e.checkin = 'Chọn ngày check-in'
      if (!form.checkout) {
        e.checkout = 'Chọn ngày check-out'
      } else if (form.checkout <= form.checkin) {
        e.checkout = 'Check-out phải sau check-in'
      } else if (calcNights() < 1) {
        e.checkout = 'Tối thiểu 1 đêm'
      }
    }
    return e
  }

  function handleNext(e: FormEvent) {
    e.preventDefault()
    const errs = validateStep(step)
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    setStep((s) => (s + 1) as 0 | 1 | 2)
  }

  async function handleSubmit() {
    if (!sessionId) return
    setLoading(true)
    setServerError('')
    const nights = calcNights()
    const total_price = room.price_per_night * nights
    try {
      const booking = await createBooking({
        session_id: sessionId,
        guest_name:  form.guest_name.trim(),
        guest_phone: form.guest_phone.trim(),
        guest_email: form.guest_email.trim(),
        room_id:   room.id,
        checkin:   form.checkin,
        checkout:  form.checkout,
        adults:    form.adults,
        children:  form.children,
        total_price,
        special_req: form.special_req.trim() || undefined,
      })
      const qr = await createVietQR(booking.id, total_price)
      onViewChange({
        type: 'vietqr',
        qrDataUrl: qr.qr_data_url,
        amount: qr.amount,
        bookingId: booking.id,
        confirmationCode: booking.confirmation_code,
        city: room.location?.city ?? 'Đà Nẵng',
        nights,
        adults: form.adults,
        children: form.children,
      })
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại')
      setLoading(false)
    }
  }

  const nights = calcNights()
  const total  = room.price_per_night * nights

  return (
    <div>
      {/* Back + title */}
      <div className="flex items-center gap-2 mb-4">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1 transition-colors"
          >
            ←
          </button>
        )}
        <h2 className="text-base font-semibold text-gray-800">Đặt phòng</h2>
      </div>

      {/* Step indicator */}
      <StepBar steps={STEPS} current={step} />

      {/* Room summary */}
      <div className="bg-sand-50 rounded-lg px-4 py-3 mb-5 flex items-center justify-between">
        <div>
          <p className="font-medium text-gray-800 text-sm">{room.name}</p>
          <p className="text-gray-500 text-xs mt-0.5">{formatVND(room.price_per_night)}/đêm</p>
        </div>
        {nights > 0 && (
          <p className="text-primary-600 font-bold text-sm">{nights} đêm · {formatVND(total)}</p>
        )}
      </div>

      {/* Step 0: Thông tin khách */}
      {step === 0 && (
        <form onSubmit={handleNext} noValidate className="space-y-3">
          <Field label="Họ và tên *" error={errors.guest_name}>
            <input type="text" value={form.guest_name}
              onChange={(e) => setField('guest_name', e.target.value)}
              placeholder="Nguyễn Văn A" className={inputCls(!!errors.guest_name)} />
          </Field>
          <Field label="Số điện thoại *" error={errors.guest_phone}>
            <input type="tel" value={form.guest_phone}
              onChange={(e) => setField('guest_phone', e.target.value)}
              placeholder="0901234567" className={inputCls(!!errors.guest_phone)} />
          </Field>
          <Field label="Email *" error={errors.guest_email}>
            <input type="email" value={form.guest_email}
              onChange={(e) => setField('guest_email', e.target.value)}
              placeholder="email@example.com" className={inputCls(!!errors.guest_email)} />
          </Field>
          <NavButtons onBack={onBack} backLabel="← Chọn phòng khác" nextLabel="Tiếp theo →" />
        </form>
      )}

      {/* Step 1: Ngày & số khách */}
      {step === 1 && (
        <form onSubmit={handleNext} noValidate className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Check-in *" error={errors.checkin}>
              <input type="date" value={form.checkin} min={today}
                onChange={(e) => setField('checkin', e.target.value)}
                className={inputCls(!!errors.checkin)} />
            </Field>
            <Field label="Check-out *" error={errors.checkout}>
              <input type="date" value={form.checkout} min={form.checkin || today}
                onChange={(e) => setField('checkout', e.target.value)}
                className={inputCls(!!errors.checkout)} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Người lớn">
              <input type="number" value={form.adults} min={1} max={6}
                onChange={(e) => setField('adults', parseInt(e.target.value) || 1)}
                className={inputCls(false)} />
            </Field>
            <Field label="Trẻ em">
              <input type="number" value={form.children} min={0} max={4}
                onChange={(e) => setField('children', parseInt(e.target.value) || 0)}
                className={inputCls(false)} />
            </Field>
          </div>
          <Field label="Yêu cầu đặc biệt">
            <textarea value={form.special_req}
              onChange={(e) => setField('special_req', e.target.value)}
              placeholder="VD: phòng tầng cao, nôi cho bé, v.v."
              rows={2} className={`${inputCls(false)} resize-none`} />
          </Field>
          <NavButtons onBack={() => setStep(0)} backLabel="← Quay lại" nextLabel="Xem xác nhận →" />
        </form>
      )}

      {/* Step 2: Review & confirm */}
      {step === 2 && (
        <div className="space-y-4">
          <ReviewRow label="Họ tên"   value={form.guest_name} />
          <ReviewRow label="Điện thoại" value={form.guest_phone} />
          <ReviewRow label="Email"    value={form.guest_email} />
          <ReviewRow label="Check-in"  value={form.checkin.split('-').reverse().join('/')} />
          <ReviewRow label="Check-out" value={form.checkout.split('-').reverse().join('/')} />
          <ReviewRow label="Khách"    value={`${form.adults} người lớn${form.children ? ` · ${form.children} trẻ em` : ''}`} />
          {form.special_req && <ReviewRow label="Yêu cầu" value={form.special_req} />}

          <div className="bg-primary-50 rounded-lg p-4 flex items-center justify-between">
            <span className="text-sm font-medium text-primary-800">Tổng thanh toán</span>
            <span className="text-lg font-bold text-primary-700">
              {nights > 0 ? formatVND(total) : '—'}
            </span>
          </div>

          {serverError && (
            <p className="text-red-600 text-xs p-2 bg-red-50 rounded">{serverError}</p>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
            >
              ← Sửa lại
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading || nights < 1}
              className="flex-2 flex-1 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Đang xử lý...' : 'Xác nhận & thanh toán'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── Sub-components ── */

function StepBar({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="flex items-center mb-5">
      {steps.map((label, i) => (
        <div key={label} className="flex items-center flex-1 last:flex-none">
          <div className="flex flex-col items-center">
            <div className={[
              'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors',
              i < current  ? 'bg-primary-600 text-white'
              : i === current ? 'bg-primary-600 text-white ring-2 ring-primary-200'
              : 'bg-gray-100 text-gray-400',
            ].join(' ')}>
              {i < current ? '✓' : i + 1}
            </div>
            <span className={`text-xs mt-1 whitespace-nowrap ${i === current ? 'text-primary-700 font-medium' : 'text-gray-400'}`}>
              {label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div className={`flex-1 h-0.5 mx-1 mb-4 ${i < current ? 'bg-primary-600' : 'bg-gray-200'}`} />
          )}
        </div>
      ))}
    </div>
  )
}

function NavButtons({
  onBack,
  backLabel,
  nextLabel,
}: {
  onBack?: () => void
  backLabel: string
  nextLabel: string
}) {
  return (
    <div className="flex gap-2 pt-1">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
        >
          {backLabel}
        </button>
      )}
      <button
        type="submit"
        className="flex-1 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors"
      >
        {nextLabel}
      </button>
    </div>
  )
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 border-b border-gray-100 last:border-0">
      <span className="text-xs text-gray-500 flex-none w-24">{label}</span>
      <span className="text-sm text-gray-800 text-right">{value}</span>
    </div>
  )
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      {children}
      {error && <p className="text-red-500 text-xs mt-0.5">{error}</p>}
    </div>
  )
}

function inputCls(hasError: boolean) {
  return [
    'w-full rounded-lg border px-3 py-1.5 text-sm bg-white',
    'focus:outline-none focus:ring-1',
    hasError ? 'border-red-400 focus:ring-red-400' : 'border-gray-200 focus:border-primary-500 focus:ring-primary-500',
  ].join(' ')
}
