# Mobile Build & Submit Guide — TripNest AI (Tuần 5-6)

Hướng dẫn build app `mobile/` bằng **EAS Build** và nộp lên **TestFlight (iOS)** /
**Google Play Internal Testing (Android)**. Bao gồm cả bước bật **remote push
notifications** (cần development/production build, không chạy được trên Expo Go).

> Tất cả lệnh chạy trong thư mục `mobile/`. EAS Build chạy trên cloud của Expo —
> **không build local trên máy Windows này**, nên không cần Xcode/Android Studio để build.

---

## 0. Tài khoản cần chuẩn bị

| Tài khoản | Bắt buộc khi | Chi phí |
|-----------|--------------|---------|
| **Expo** (expo.dev) | Luôn cần để chạy `eas build` | Miễn phí (có hạn mức build free) |
| **Apple Developer Program** | Build iOS + TestFlight | 99 USD/năm |
| **Google Play Console** | Play Internal Testing | 25 USD (một lần) |

Chưa có tài khoản nào cũng **vẫn build được file cài đặt nội bộ** (profile
`preview` → APK Android) để test trên máy Android thật mà không cần Play Console.
iOS bắt buộc Apple Developer ngay cả với build nội bộ.

---

## 1. Cài CLI & đăng nhập Expo

```bash
npm install -g eas-cli       # hoặc: npx eas-cli@latest <lệnh>
eas login                    # đăng nhập tài khoản expo.dev
```

## 2. Liên kết project (điền `projectId` tự động)

```bash
cd mobile
eas init
```

`eas init` sẽ:
- Tạo project trên expo.dev (slug `tripnest-ai`).
- **Tự ghi `extra.eas.projectId` và `owner` vào `app.json`** — đây chính là
  `projectId` mà code lấy push token cần (`lib/notifications.ts → resolveProjectId()`).
  Trước khi chạy `eas init`, `projectId` chưa tồn tại nên remote push tự bỏ qua
  (app vẫn chạy bình thường, chỉ thiếu push từ xa).

> File `eas.json` (build profiles) đã có sẵn trong repo — không cần tạo lại.

## 3. Cài `expo-dev-client` (cho development build + push)

```bash
npx expo install expo-dev-client
```

Lệnh này để Expo tự chọn version khớp SDK 56 (đừng pin tay trong `package.json`).

---

## 4. Build

`eas.json` đã định nghĩa 3 profile, tất cả đều set
`EXPO_PUBLIC_API_URL=https://tripnest-ai-backend.fly.dev` (backend production trên Fly):

| Profile | Dùng để | Output |
|---------|---------|--------|
| `development` | Dev build có dev-client + **test push** trên máy thật | dev client (internal) |
| `preview` | Bản test nội bộ cho QA/tester | **APK** (Android) / IPA ad-hoc (iOS) |
| `production` | Bản nộp store | AAB (Android) / IPA store (iOS) |

```bash
# Development build (bật được remote push, debug menu):
eas build --profile development --platform android
eas build --profile development --platform ios

# Bản test nội bộ (APK cài thẳng vào Android, không cần Play):
eas build --profile preview --platform android

# Bản nộp store:
eas build --profile production --platform all
```

Lần build iOS đầu tiên EAS sẽ hỏi đăng nhập Apple và **tự tạo
certificate/provisioning profile + APNs key** (chọn "let EAS handle it"). Android
lần đầu EAS tự tạo **keystore** (giữ nguyên, đừng tạo lại — mất keystore = không
update được app trên Play).

Build xong, mở link EAS để tải file hoặc cài trực tiếp qua QR (profile internal).

---

## 5. Remote push notifications — kiểm tra

Remote push **chỉ hoạt động trên dev/preview/production build**, KHÔNG hoạt động
trên Expo Go (SDK 53+). Luồng đã code sẵn:

1. User bật "Theo dõi giá" trên 1 phòng (tab Khám phá → 🔔).
2. App xin quyền notification, lấy Expo push token (`registerForPushNotificationsAsync`)
   và gửi lên backend `POST /push/register` kèm email → backend lưu token theo email.
3. Mỗi ngày 08:00 (VN) scheduler backend chạy `check_price_alerts()`: so giá hiện
   tại của phòng với giá mục tiêu; nếu giảm tới ngưỡng → gửi push qua Expo Push API.
4. User chạm vào push → app mở tab **Theo dõi** (`_layout.tsx` xử lý `type: price_drop`).

**Test nhanh không cần chờ giá giảm:**

```bash
# (a) Gửi push test tới mọi thiết bị đã đăng ký dưới 1 email:
curl -X POST "https://tripnest-ai-backend.fly.dev/push/test?email=ban@example.com"

# (b) Giả lập giá giảm để trigger đúng luồng price-alert → push:
curl -X POST https://tripnest-ai-backend.fly.dev/price-alerts/check \
  -H "Content-Type: application/json" \
  -d '{"price_overrides": {"da-nang-intercontinental-ocean-view": 100000}}'
```

> Lưu ý: token push hiện lưu **in-memory** ở backend (mất khi restart Fly). Production
> thật nên chuyển sang DB/Redis — xem `routers/push.py` (`_tokens`).

---

## 6. Nộp store

### iOS — TestFlight

```bash
eas submit --profile production --platform ios
```

- Cần Apple Developer. EAS hỏi App Store Connect API key (hoặc Apple ID) → upload IPA.
- Lần đầu: tạo app trên [App Store Connect](https://appstoreconnect.apple.com)
  với Bundle ID `com.tripnest.ai` (khớp `app.json`).
- Sau khi Apple xử lý (~5-30 phút), vào **TestFlight** → thêm Internal Testers
  (tối đa 100, không cần Apple review) → tester cài qua app **TestFlight**.

### Android — Play Internal Testing

```bash
eas submit --profile production --platform android
```

- Cần Google Play Console + tạo app với package `com.tripnest.ai`.
- Lần đầu cần upload thủ công 1 bản AAB qua Play Console để khởi tạo, hoặc cấu hình
  Google Service Account key cho `eas submit` (xem
  https://docs.expo.dev/submit/android/).
- Vào **Testing → Internal testing** → tạo release → thêm tester (email) → chia sẻ
  link opt-in. Internal testing **không cần Google review**, tester cài qua Play Store.

---

## 7. Cập nhật version cho lần build sau

- `app.json` → `version` (vd `1.0.1`): version hiển thị + `runtimeVersion` (policy `appVersion`).
- `ios.buildNumber` / `android.versionCode`: với profile `production`, `eas.json` đã bật
  `autoIncrement` nên EAS tự tăng — chỉ cần đổi `version` khi có thay đổi đáng kể.

---

## Checklist Tuần 5-6

- [x] `eas.json` (development / preview / production + submit)
- [x] `app.json`: runtimeVersion, splash, version/buildNumber/versionCode, cấu hình `expo-notifications`
- [x] Remote push: đăng ký token (mobile) + `/push/register`, `/push/test`, trigger theo price-alert (backend)
- [ ] `eas init` (điền projectId) — **cần làm khi có tài khoản Expo**
- [ ] `npx expo install expo-dev-client`
- [ ] `eas build --profile development` → test push trên máy thật
- [ ] Apple Developer / Play Console → `eas submit` → TestFlight / Internal Testing
