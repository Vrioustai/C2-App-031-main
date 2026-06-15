import logging
import os
import asyncio
import resend
from datetime import datetime

logger = logging.getLogger(__name__)


def _fmt_vnd(amount: int) -> str:
    return f"{amount:,}".replace(",", ".") + " ₫"


def _fmt_date(date_str: str) -> str:
    try:
        return datetime.strptime(date_str, "%Y-%m-%d").strftime("%d/%m/%Y")
    except Exception:
        return date_str


def _build_html(booking: dict, room: dict) -> str:
    nights = 1
    try:
        d1 = datetime.strptime(booking["checkin"], "%Y-%m-%d")
        d2 = datetime.strptime(booking["checkout"], "%Y-%m-%d")
        nights = max(1, (d2 - d1).days)
    except Exception:
        pass

    guests = f"{booking.get('adults', 2)} người lớn"
    if booking.get("children", 0):
        guests += f", {booking['children']} trẻ em"

    special_req = booking.get("special_req") or ""
    special_row = f"""
        <tr>
          <td style="padding:6px 0;color:#6b7280;font-size:14px;">Yêu cầu đặc biệt</td>
          <td style="padding:6px 0;font-size:14px;text-align:right;">{special_req}</td>
        </tr>""" if special_req else ""

    return f"""
<!DOCTYPE html>
<html lang="vi">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:32px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;max-width:560px;width:100%;">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#0ea5e9,#0284c7);padding:32px 40px;text-align:center;">
            <p style="margin:0;font-size:22px;font-weight:700;color:#ffffff;letter-spacing:1px;">🏖️ TripNest AI</p>
            <p style="margin:8px 0 0;font-size:14px;color:#bae6fd;">Resort Booking Assistant</p>
          </td>
        </tr>

        <!-- Body -->
        <tr><td style="padding:36px 40px;">

          <p style="margin:0 0 4px;font-size:15px;color:#374151;">Xin chào <strong>{booking.get('guest_name', '')}</strong>,</p>
          <p style="margin:0 0 24px;font-size:14px;color:#6b7280;">Đặt phòng của bạn đã được xác nhận thành công. Dưới đây là thông tin chi tiết.</p>

          <!-- Confirmation code -->
          <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;padding:16px 20px;margin-bottom:24px;text-align:center;">
            <p style="margin:0 0 4px;font-size:12px;color:#0284c7;text-transform:uppercase;letter-spacing:1px;">Mã xác nhận</p>
            <p style="margin:0;font-size:28px;font-weight:800;color:#0369a1;letter-spacing:3px;">{booking.get('confirmation_code', '')}</p>
          </div>

          <!-- Room info -->
          <div style="background:#f9fafb;border-radius:8px;padding:20px;margin-bottom:24px;">
            <p style="margin:0 0 12px;font-size:13px;font-weight:600;color:#374151;text-transform:uppercase;letter-spacing:0.5px;">Thông tin phòng</p>
            <p style="margin:0 0 4px;font-size:17px;font-weight:700;color:#111827;">{room.get('name', booking.get('room_id', ''))}</p>
            <p style="margin:0;font-size:13px;color:#6b7280;">{room.get('description', '')[:100]}</p>
          </div>

          <!-- Booking details -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
            <tr>
              <td style="padding:6px 0;color:#6b7280;font-size:14px;">Check-in</td>
              <td style="padding:6px 0;font-size:14px;font-weight:600;text-align:right;">{_fmt_date(booking.get('checkin', ''))}</td>
            </tr>
            <tr style="border-top:1px solid #f3f4f6;">
              <td style="padding:6px 0;color:#6b7280;font-size:14px;">Check-out</td>
              <td style="padding:6px 0;font-size:14px;font-weight:600;text-align:right;">{_fmt_date(booking.get('checkout', ''))}</td>
            </tr>
            <tr style="border-top:1px solid #f3f4f6;">
              <td style="padding:6px 0;color:#6b7280;font-size:14px;">Số đêm</td>
              <td style="padding:6px 0;font-size:14px;text-align:right;">{nights} đêm</td>
            </tr>
            <tr style="border-top:1px solid #f3f4f6;">
              <td style="padding:6px 0;color:#6b7280;font-size:14px;">Khách</td>
              <td style="padding:6px 0;font-size:14px;text-align:right;">{guests}</td>
            </tr>
            <tr style="border-top:1px solid #f3f4f6;">
              <td style="padding:6px 0;color:#6b7280;font-size:14px;">Số điện thoại</td>
              <td style="padding:6px 0;font-size:14px;text-align:right;">{booking.get('guest_phone', '')}</td>
            </tr>{special_row}
            <tr style="border-top:2px solid #e5e7eb;">
              <td style="padding:12px 0 6px;font-size:15px;font-weight:700;color:#111827;">Tổng thanh toán</td>
              <td style="padding:12px 0 6px;font-size:18px;font-weight:800;color:#0284c7;text-align:right;">{_fmt_vnd(booking.get('total_price', 0))}</td>
            </tr>
          </table>

          <!-- Checkin instructions -->
          <div style="background:#fefce8;border:1px solid #fde68a;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
            <p style="margin:0 0 8px;font-size:13px;font-weight:600;color:#92400e;">📋 Hướng dẫn check-in</p>
            <p style="margin:0 0 4px;font-size:13px;color:#78350f;">• Check-in từ <strong>14:00</strong>, check-out trước <strong>12:00</strong></p>
            <p style="margin:0 0 4px;font-size:13px;color:#78350f;">• Mang theo CCCD/Hộ chiếu khi nhận phòng</p>
            <p style="margin:0;font-size:13px;color:#78350f;">• Xuất trình mã xác nhận <strong>{booking.get('confirmation_code', '')}</strong> tại lễ tân</p>
          </div>

          <p style="margin:0;font-size:13px;color:#9ca3af;text-align:center;">Cần hỗ trợ? Chat với TripNest AI hoặc gọi <strong>1900 xxxx</strong></p>
        </td></tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f9fafb;padding:20px 40px;text-align:center;border-top:1px solid #e5e7eb;">
            <p style="margin:0;font-size:12px;color:#9ca3af;">© 2026 TripNest AI · Email này được gửi tự động, vui lòng không reply</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>"""


def _send_sync(booking: dict, room: dict) -> bool:
    api_key = os.getenv("RESEND_API_KEY", "")
    if not api_key:
        logger.info("[email] RESEND_API_KEY chưa set — bỏ qua gửi mail")
        return False

    resend.api_key = api_key
    from_addr = os.getenv("RESEND_FROM", "onboarding@resend.dev")

    result = resend.Emails.send({
        "from": f"TripNest AI <{from_addr}>",
        "to": [booking["guest_email"]],
        "subject": f"Xác nhận đặt phòng #{booking['confirmation_code']} — TripNest",
        "html": _build_html(booking, room),
    })
    email_id = getattr(result, "id", None) or (isinstance(result, dict) and result.get("id"))
    if not email_id:
        raise RuntimeError(f"Resend trả về lỗi: {result}")
    return True


async def send_booking_confirmation(booking: dict, room: dict) -> bool:
    try:
        return await asyncio.to_thread(_send_sync, booking, room)
    except Exception as e:
        logger.error(f"[email] Lỗi gửi mail xác nhận booking {booking.get('id')}: {e}")
        return False


# ─── Reminder email (3 days before check-in) ──────────────────────────────────

def _build_reminder_html(booking: dict, weather: dict, days_left: int) -> str:
    name = booking.get("guest_name", "Quý khách")
    code = booking.get("confirmation_code", "")
    checkin_display  = _fmt_date(booking.get("checkin", ""))
    checkout_display = _fmt_date(booking.get("checkout", ""))
    room_name = booking.get("room_name") or booking.get("room_id", "")
    city  = weather.get("city", "Đà Nẵng")
    icon  = weather.get("icon", "🌤️")
    desc  = weather.get("description", "trời đẹp")
    t_max = weather.get("temp_max", 30)
    t_min = weather.get("temp_min", 26)

    day_word = "ngày" if days_left > 1 else "ngày"

    # Khi weather có error (API sập / ngoài cửa sổ dự báo), các giá trị trên là
    # placeholder bịa — không được trình bày như dự báo thật trong email.
    if weather.get("error"):
        weather_block = f"""
          <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:20px;margin-bottom:20px;">
            <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#92400e;text-transform:uppercase;letter-spacing:0.5px;">🌤️ Thời tiết {city} ngày check-in</p>
            <p style="margin:0;font-size:14px;color:#6b7280;">Chưa có dự báo chính xác tại thời điểm gửi mail — bạn nhớ kiểm tra thời tiết trước ngày khởi hành nhé!</p>
          </div>"""
    else:
        weather_block = f"""
          <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:20px;margin-bottom:20px;">
            <p style="margin:0 0 10px;font-size:13px;font-weight:600;color:#92400e;text-transform:uppercase;letter-spacing:0.5px;">🌤️ Dự báo thời tiết {city} ngày check-in</p>
            <div style="display:flex;align-items:center;gap:16px;">
              <span style="font-size:40px;line-height:1;">{icon}</span>
              <div>
                <p style="margin:0;font-size:18px;font-weight:700;color:#111827;">{t_max}°C / {t_min}°C</p>
                <p style="margin:4px 0 0;font-size:14px;color:#6b7280;">{desc.capitalize()}</p>
              </div>
            </div>
          </div>"""

    return f"""
<!DOCTYPE html>
<html lang="vi">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:32px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;max-width:560px;width:100%;">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#f59e0b,#d97706);padding:32px 40px;text-align:center;">
            <p style="margin:0;font-size:36px;">⏰</p>
            <p style="margin:8px 0 0;font-size:20px;font-weight:700;color:#fff;">Check-in còn {days_left} {day_word} nữa!</p>
            <p style="margin:6px 0 0;font-size:14px;color:#fef3c7;">🏖️ TripNest AI — Resort Booking Assistant</p>
          </td>
        </tr>

        <!-- Body -->
        <tr><td style="padding:32px 40px;">

          <p style="margin:0 0 20px;font-size:15px;color:#374151;">
            Xin chào <strong>{name}</strong>! Chúng tôi rất háo hức được đón bạn. Dưới đây là một số thông tin hữu ích cho chuyến nghỉ dưỡng sắp tới.
          </p>

          <!-- Weather -->
          {weather_block}

          <!-- Booking recap -->
          <div style="background:#f9fafb;border-radius:8px;padding:20px;margin-bottom:20px;">
            <p style="margin:0 0 12px;font-size:13px;font-weight:600;color:#374151;text-transform:uppercase;letter-spacing:0.5px;">📋 Thông tin đặt phòng</p>
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="padding:5px 0;font-size:14px;color:#6b7280;">Phòng</td>
                <td style="padding:5px 0;font-size:14px;font-weight:600;text-align:right;color:#111827;">{room_name}</td>
              </tr>
              <tr style="border-top:1px solid #e5e7eb;">
                <td style="padding:5px 0;font-size:14px;color:#6b7280;">Check-in</td>
                <td style="padding:5px 0;font-size:14px;font-weight:600;text-align:right;">{checkin_display} (14:00)</td>
              </tr>
              <tr style="border-top:1px solid #e5e7eb;">
                <td style="padding:5px 0;font-size:14px;color:#6b7280;">Check-out</td>
                <td style="padding:5px 0;font-size:14px;font-weight:600;text-align:right;">{checkout_display} (12:00)</td>
              </tr>
              <tr style="border-top:1px solid #e5e7eb;">
                <td style="padding:5px 0;font-size:14px;color:#6b7280;">Mã xác nhận</td>
                <td style="padding:5px 0;font-size:15px;font-weight:800;text-align:right;color:#0284c7;letter-spacing:2px;">{code}</td>
              </tr>
            </table>
          </div>

          <!-- Upsell -->
          <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:20px;margin-bottom:24px;">
            <p style="margin:0 0 12px;font-size:13px;font-weight:600;color:#166534;text-transform:uppercase;letter-spacing:0.5px;">🎯 Ưu đãi đặc biệt cho bạn</p>
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="padding:6px 0;font-size:14px;color:#374151;">🏄 Tour tham quan bán đảo Sơn Trà</td>
                <td style="padding:6px 0;font-size:13px;font-weight:600;color:#16a34a;text-align:right;white-space:nowrap;">450.000 ₫/người</td>
              </tr>
              <tr style="border-top:1px solid #dcfce7;">
                <td style="padding:6px 0;font-size:14px;color:#374151;">🚌 Đưa đón sân bay khứ hồi</td>
                <td style="padding:6px 0;font-size:13px;font-weight:600;color:#16a34a;text-align:right;white-space:nowrap;">350.000 ₫/chiều</td>
              </tr>
              <tr style="border-top:1px solid #dcfce7;">
                <td style="padding:6px 0;font-size:14px;color:#374151;">🍽️ Gói BBQ bãi biển buổi tối</td>
                <td style="padding:6px 0;font-size:13px;font-weight:600;color:#16a34a;text-align:right;white-space:nowrap;">680.000 ₫/người</td>
              </tr>
            </table>
            <p style="margin:14px 0 0;font-size:12px;color:#6b7280;">Liên hệ lễ tân hoặc chat với TripNest AI để đặt thêm dịch vụ. Ưu đãi đặt trước 24h trước check-in.</p>
          </div>

          <!-- CTA -->
          <div style="text-align:center;margin-bottom:20px;">
            <p style="margin:0;font-size:14px;color:#374151;">Cần hỗ trợ? Chat ngay với TripNest AI hoặc gọi <strong>1900 xxxx</strong></p>
          </div>

          <p style="margin:0;font-size:15px;color:#374151;text-align:center;">
            Hẹn gặp <strong>{name}</strong> trong <strong>{days_left} ngày</strong> nữa! 🌊
          </p>
        </td></tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f9fafb;padding:20px 40px;text-align:center;border-top:1px solid #e5e7eb;">
            <p style="margin:0;font-size:12px;color:#9ca3af;">© 2026 TripNest AI · Email tự động, vui lòng không reply</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>"""


def _send_reminder_sync(booking: dict, weather: dict, days_left: int) -> bool:
    api_key = os.getenv("RESEND_API_KEY", "")
    if not api_key:
        logger.info("[reminder] RESEND_API_KEY chưa set — bỏ qua")
        return False

    resend.api_key = api_key
    from_addr = os.getenv("RESEND_FROM", "onboarding@resend.dev")
    name = booking.get("guest_name", "Quý khách")

    result = resend.Emails.send({
        "from": f"TripNest AI <{from_addr}>",
        "to": [booking["guest_email"]],
        "subject": f"⏰ Check-in còn {days_left} ngày — {name} ơi, chuẩn bị chưa?",
        "html": _build_reminder_html(booking, weather, days_left),
    })
    email_id = getattr(result, "id", None) or (isinstance(result, dict) and result.get("id"))
    if not email_id:
        raise RuntimeError(f"Resend trả về lỗi: {result}")
    return True


async def send_checkin_reminder(booking: dict, weather: dict, days_left: int = 3) -> bool:
    try:
        return await asyncio.to_thread(_send_reminder_sync, booking, weather, days_left)
    except Exception as e:
        logger.error(f"[reminder] Lỗi gửi reminder booking {booking.get('id')}: {e}")
        return False
