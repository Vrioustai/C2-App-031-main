import httpx
import os

VIETQR_BASE = "https://api.vietqr.vn/v2"


class VietQRError(Exception):
    pass


async def generate_qr(booking_id: str, amount: int) -> dict:
    payload = {
        "accountNo": os.getenv("VIETQR_BANK_ACCOUNT", ""),
        "accountName": os.getenv("VIETQR_ACCOUNT_NAME", "TRIPNEST AI"),
        "acqId": os.getenv("VIETQR_BANK_BIN", ""),
        "amount": amount,
        "addInfo": f"TRIPNEST {booking_id[:8].upper()}",
        "format": "text",
        "template": "compact",
    }

    # Mock QR cho dev khi chưa có tài khoản VietQR thật
    if not payload["accountNo"] or not payload["acqId"]:
        return {
            "qr_data_url": f"https://img.vietqr.io/image/970415-demo-compact.png?amount={amount}&addInfo=TRIPNEST+{booking_id[:8].upper()}",
            "booking_id": booking_id,
            "amount": amount,
        }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(f"{VIETQR_BASE}/generate", json=payload)
            response.raise_for_status()
            data = response.json()
            qr_url = data.get("data", {}).get("qrDataURL")
            if not qr_url:
                raise VietQRError(f"VietQR trả về lỗi: {data.get('desc', 'unknown')}")
            return {
                "qr_data_url": qr_url,
                "booking_id": booking_id,
                "amount": amount,
            }
    except httpx.TimeoutException:
        raise VietQRError("VietQR timeout — vui lòng thử lại")
    except httpx.HTTPStatusError as e:
        raise VietQRError(f"VietQR error: {e.response.status_code}")
