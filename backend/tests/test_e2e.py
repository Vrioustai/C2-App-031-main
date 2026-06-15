"""
E2E Booking Flow Tests — phần deterministic của user journey (không gọi LLM).

Flow: tạo booking → sinh VietQR → xác nhận thanh toán → kiểm tra trạng thái.
Bước hội thoại AI (need collection, match score) được cover riêng bởi
test_rag_retrieval.py + test_match_score.py.

External services được cô lập:
- VietQR: xóa env bank account → service tự trả mock QR (không gọi network)
- Email (Resend): stub trả False — flow phải vẫn hoàn tất khi email lỗi

Chạy: cd backend && pytest tests/test_e2e.py -v
"""
import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from routers import bookings, payment


BOOKING_PAYLOAD = {
    "session_id": "test-e2e-session",
    "guest_name": "Nguyễn Văn Test",
    "guest_phone": "0901234567",
    "guest_email": "test-e2e@example.com",
    "room_id": "dn-deluxe-family-suite",
    "checkin": "2026-07-10",
    "checkout": "2026-07-12",
    "adults": 2,
    "children": 2,
    "total_price": 9_000_000,
    "special_req": "Phòng tầng cao",
}


@pytest.fixture(scope="module")
async def _ensure_tables():
    """Bảng phải tồn tại trước khi router persist booking (dev DB SQLite)."""
    import models.booking_db  # noqa: F401 — đăng ký bảng vào metadata
    from db.database import Base, engine
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


@pytest.fixture
def app(monkeypatch, _ensure_tables) -> FastAPI:
    # Ép vietqr_service đi nhánh mock QR — không gọi api.vietqr.vn
    monkeypatch.delenv("VIETQR_BANK_ACCOUNT", raising=False)
    monkeypatch.delenv("VIETQR_BANK_BIN", raising=False)

    # Email lỗi không được chặn confirm payment
    async def _email_stub(record: dict, room: dict) -> bool:
        return False

    monkeypatch.setattr(payment, "send_booking_confirmation", _email_stub)

    test_app = FastAPI()
    test_app.include_router(bookings.router, prefix="/bookings")
    test_app.include_router(payment.router, prefix="/payment")
    return test_app


@pytest.fixture
async def client(app):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c


# ─── Happy path ──────────────────────────────────────────────────────────────

async def test_full_booking_flow(client):
    # 1. Tạo booking
    res = await client.post("/bookings", json=BOOKING_PAYLOAD)
    assert res.status_code == 200, res.text
    booking = res.json()
    assert booking["status"] == "pending"
    assert booking["confirmation_code"].startswith("TN")
    assert booking["total_price"] == BOOKING_PAYLOAD["total_price"]
    booking_id = booking["id"]

    # 2. Sinh VietQR
    res = await client.post(
        "/payment/vietqr",
        json={"booking_id": booking_id, "amount": booking["total_price"]},
    )
    assert res.status_code == 200, res.text
    qr = res.json()
    assert qr["qr_data_url"].startswith("https://")
    assert qr["amount"] == BOOKING_PAYLOAD["total_price"]

    # 3. Xác nhận thanh toán với đúng confirmation code
    res = await client.post(
        f"/payment/confirm/{booking_id}",
        json={"confirmation_code": booking["confirmation_code"]},
    )
    assert res.status_code == 200, res.text
    confirm = res.json()
    assert confirm["status"] == "paid"
    assert confirm["email_sent"] is False  # email stub trả False, flow vẫn xong

    # 4. Trạng thái thanh toán + booking record phản ánh đã thanh toán
    res = await client.get(f"/payment/status/{booking_id}")
    assert res.status_code == 200
    assert res.json()["status"] == "paid"

    res = await client.get(f"/bookings/{booking_id}")
    assert res.status_code == 200
    assert res.json()["status"] == "paid"


# ─── Negative cases ──────────────────────────────────────────────────────────

async def test_confirm_sai_ma_xac_nhan_tra_403(client):
    res = await client.post("/bookings", json=BOOKING_PAYLOAD)
    booking_id = res.json()["id"]

    res = await client.post(
        f"/payment/confirm/{booking_id}",
        json={"confirmation_code": "TNSAIMA99"},
    )
    assert res.status_code == 403


async def test_confirm_booking_khong_ton_tai_tra_404(client):
    res = await client.post(
        "/payment/confirm/khong-ton-tai-id",
        json={"confirmation_code": "TNXXXXXX"},
    )
    assert res.status_code == 404


async def test_vietqr_so_tien_khong_hop_le_tra_400(client):
    res = await client.post(
        "/payment/vietqr",
        json={"booking_id": "abc-123", "amount": 0},
    )
    assert res.status_code == 400


async def test_booking_sdt_sai_format_tra_422(client):
    bad = {**BOOKING_PAYLOAD, "guest_phone": "12345"}
    res = await client.post("/bookings", json=bad)
    assert res.status_code == 422
