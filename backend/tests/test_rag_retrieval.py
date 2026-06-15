"""
RAG Retrieval Quality Tests — 20 câu hỏi chuẩn từ testing.md
Yêu cầu: chroma_db đã được build (python scripts/embed_knowledge_base.py).
Embeddings chạy local (all-MiniLM-L6-v2) — KHÔNG cần OPENAI_API_KEY.

Chạy: cd backend && pytest tests/test_rag_retrieval.py -v
"""
import pytest


# ─── Helper ──────────────────────────────────────────────────────────────────

def retrieve(retriever, query: str) -> list:
    """Trả về danh sách documents retrieved cho query."""
    return retriever.invoke(query)


def has_category(docs, category: str) -> bool:
    return any(d.metadata.get("category") == category for d in docs)


def has_keyword(docs, keyword: str) -> bool:
    return any(keyword.lower() in d.page_content.lower() for d in docs)


# ─── Policy Questions (10 câu) ────────────────────────────────────────────────

def test_huy_phong_truoc_7_ngay(retriever):
    docs = retrieve(retriever, "Nếu tôi hủy phòng trước 7 ngày thì được hoàn bao nhiêu tiền?")
    assert has_category(docs, "policy")
    assert has_keyword(docs, "hủy") or has_keyword(docs, "hoàn tiền")


def test_tre_5_tuoi_mat_phi(retriever):
    docs = retrieve(retriever, "Trẻ 5 tuổi có mất phí không?")
    assert has_category(docs, "policy")
    assert has_keyword(docs, "trẻ") or has_keyword(docs, "6 tuổi")


def test_checkin_som_10h(retriever):
    docs = retrieve(retriever, "Check-in sớm lúc 10 giờ sáng được không?")
    assert has_category(docs, "policy")
    assert has_keyword(docs, "check-in") or has_keyword(docs, "sớm")


def test_thu_cung(retriever):
    docs = retrieve(retriever, "Khách sạn có cho mang thú cưng không?")
    assert has_category(docs, "policy")
    assert has_keyword(docs, "thú cưng")


def test_an_sang_included(retriever):
    docs = retrieve(retriever, "Ăn sáng có included trong giá phòng không?")
    assert has_category(docs, "policy") or has_category(docs, "room")
    assert has_keyword(docs, "sáng") or has_keyword(docs, "breakfast")


def test_giuong_phu(retriever):
    docs = retrieve(retriever, "Tôi có thể đặt thêm giường phụ không?")
    assert has_category(docs, "policy")
    assert has_keyword(docs, "giường phụ") or has_keyword(docs, "giường")


def test_huy_trong_24h(retriever):
    docs = retrieve(retriever, "Nếu hủy trong vòng 24 giờ thì sao?")
    assert has_category(docs, "policy")
    assert has_keyword(docs, "24") or has_keyword(docs, "hủy")


def test_bai_do_xe(retriever):
    docs = retrieve(retriever, "Có bãi đậu xe miễn phí không?")
    assert has_category(docs, "policy")
    assert has_keyword(docs, "xe") or has_keyword(docs, "đậu")


def test_tre_10_tuoi_tinh_nguoi_lon_hay_tre_em(retriever):
    docs = retrieve(retriever, "Trẻ 10 tuổi tính là người lớn hay trẻ em?")
    assert has_category(docs, "policy")
    assert has_keyword(docs, "tuổi") or has_keyword(docs, "trẻ")


def test_checkout_muon(retriever):
    docs = retrieve(retriever, "Check-out muộn có tính thêm tiền không?")
    assert has_category(docs, "policy")
    assert has_keyword(docs, "check-out") or has_keyword(docs, "muộn")


# ─── Room Recommendation Questions (5 câu) ───────────────────────────────────

def test_gia_dinh_4_nguoi_ngan_sach_10_trieu(retriever):
    docs = retrieve(retriever, "Tôi có 2 người lớn 2 trẻ em, ngân sách 10 triệu 3 đêm, phòng nào phù hợp?")
    assert has_category(docs, "room") or has_category(docs, "package")
    assert has_keyword(docs, "family") or has_keyword(docs, "gia đình")


def test_phong_co_ho_boi_rieng(retriever):
    docs = retrieve(retriever, "Phòng nào có hồ bơi riêng?")
    assert has_category(docs, "room")
    assert has_keyword(docs, "pool") or has_keyword(docs, "hồ bơi")


def test_goi_honeymoon(retriever):
    docs = retrieve(retriever, "Gói nào phù hợp cho honeymoon?")
    assert has_category(docs, "package") or has_category(docs, "room")
    assert has_keyword(docs, "honeymoon") or has_keyword(docs, "lãng mạn")


def test_so_sanh_deluxe_superior(retriever):
    docs = retrieve(retriever, "Deluxe Suite khác Superior Pool View ở điểm nào?")
    assert has_category(docs, "room")
    assert has_keyword(docs, "deluxe") or has_keyword(docs, "superior")


def test_phong_re_nhat(retriever):
    docs = retrieve(retriever, "Phòng rẻ nhất còn trống cuối tuần này là phòng nào?")
    assert has_category(docs, "room")
    assert len(docs) >= 1


# ─── Booking Flow Questions (5 câu) ──────────────────────────────────────────

def test_dat_phong_deluxe_family_suite(retriever):
    docs = retrieve(retriever, "Tôi muốn đặt phòng Deluxe Family Suite cho 2 đêm")
    assert has_category(docs, "room")
    assert has_keyword(docs, "deluxe") or has_keyword(docs, "family")


def test_thanh_toan_bang_cach_nao(retriever):
    docs = retrieve(retriever, "Đặt phòng xong thanh toán bằng cách nào?")
    assert has_category(docs, "policy")
    assert has_keyword(docs, "thanh toán") or has_keyword(docs, "VietQR")


def test_tang_cao(retriever):
    docs = retrieve(retriever, "Tôi có thể yêu cầu phòng ở tầng cao không?")
    # Có thể không có thông tin này — test kiểm tra ít nhất có kết quả
    assert len(docs) >= 1


def test_xac_nhan_sau_quet_qr(retriever):
    docs = retrieve(retriever, "Sau khi quét QR thì bao lâu nhận được xác nhận?")
    assert has_category(docs, "policy")
    assert has_keyword(docs, "xác nhận") or has_keyword(docs, "email")


def test_dat_nham_ngay(retriever):
    docs = retrieve(retriever, "Tôi đặt nhầm ngày, có thể thay đổi không?")
    assert has_category(docs, "policy")
    assert has_keyword(docs, "hủy") or has_keyword(docs, "thay đổi")
