# TripNest AI — Mobile (React Native + Expo)

App di động cho TripNest AI, kết nối thẳng tới FastAPI backend (`/chat` streaming).

## Stack

- Expo SDK 56 + React Native 0.85 (New Architecture)
- expo-router (file-based routing)
- `expo/fetch` — streaming response từ backend (WinterCG fetch)
- TypeScript strict

## Chạy dev

```bash
cd mobile
npm install
npm start          # Expo Dev Server — quét QR bằng app Expo Go
```

Backend phải chạy trước: `cd backend && uvicorn main:app --reload --host 0.0.0.0`
(`--host 0.0.0.0` bắt buộc để device thật gọi được qua LAN).

### Backend URL

Tự động phát hiện theo thứ tự:

1. `EXPO_PUBLIC_API_URL` trong `.env` (vd: `EXPO_PUBLIC_API_URL=http://192.168.1.10:8000`)
2. IP máy dev từ Metro `hostUri` — hoạt động với device thật cùng Wi-Fi
3. Android emulator → `http://10.0.2.2:8000`
4. iOS simulator / web → `http://localhost:8000`

> Lưu ý: backend cần thêm origin mobile vào `CORS_ORIGINS` nếu chạy web build.
> Native app không bị CORS chặn.

## Cấu trúc

```
app/            → expo-router screens (_layout, index = chat)
components/chat/→ MessageBubble, AgentSteps, RoomCards, ChatInput, MarkdownLite
lib/            → use-chat (streaming hook), parse-stream (port từ frontend),
                  config (API URL + theme), types
```

## Roadmap (3-6 tuần)

- [x] Tuần 1: Chat streaming + agent step chips + Match Score room cards
- [x] Tuần 2: Booking form + VietQR display trong app (form → QR + countdown → giả lập thanh toán → sentinel itinerary)
- [x] Tuần 3: Tabs: Khám phá (rooms/packages/promotions), Cẩm nang (news)
- [x] Tuần 4: Itinerary card trong chat (copy/share/sources), price alerts (modal đăng ký + tab Theo dõi), local notifications (xác nhận alert, xác nhận thanh toán, nhắc check-in trước 1 ngày)
- [x] Tuần 5-6 (code/config): `eas.json` + cấu hình production trong `app.json`; remote push (đăng ký Expo token → backend đẩy thông báo khi giá giảm); polish. Bước build/submit cần tài khoản Expo/Apple/Google — xem **[docs/Mobile-Build-Guide.md](../docs/Mobile-Build-Guide.md)**.

## EAS Build & remote push

Xem **[docs/Mobile-Build-Guide.md](../docs/Mobile-Build-Guide.md)** cho toàn bộ quy trình:
`eas init` → `eas build` (development/preview/production) → TestFlight / Play Internal Testing.

Remote push **chỉ chạy trên dev/preview/production build** (không chạy trên Expo Go).
Token đăng ký khi user bật "Theo dõi giá"; backend `check_price_alerts` đẩy push khi giá giảm.
