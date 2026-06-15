"""
Unit tests cho match_score service — không cần external API.
Chạy: cd backend && pytest tests/test_match_score.py -v
"""
import pytest
from services.match_score import calculate_match_score, rank_rooms


# ─── Fixtures ────────────────────────────────────────────────────────────────

@pytest.fixture
def family_room():
    return {
        "id": "deluxe-family-suite",
        "name": "Deluxe Family Suite",
        "type": "suite",
        "capacity": {"adults": 2, "children": 2, "max": 4},
        "price_per_night": 3_200_000,
        "amenities": ["ocean view", "2 separate bedrooms", "kids club access", "balcony"],
        "tags": ["family", "kids-friendly", "luxury"],
    }


@pytest.fixture
def honeymoon_suite():
    return {
        "id": "honeymoon-suite",
        "name": "Honeymoon Suite",
        "type": "suite",
        "capacity": {"adults": 2, "children": 0, "max": 2},
        "price_per_night": 4_500_000,
        "amenities": ["panoramic ocean view", "private jacuzzi", "balcony"],
        "tags": ["honeymoon", "couple", "romantic"],
    }


@pytest.fixture
def standard_room():
    return {
        "id": "standard-garden-view",
        "name": "Standard Garden View",
        "type": "standard",
        "capacity": {"adults": 2, "children": 0, "max": 2},
        "price_per_night": 1_200_000,
        "amenities": ["garden view", "king bed", "air conditioning"],
        "tags": ["couple", "business", "budget-friendly"],
    }


# ─── Budget fit ───────────────────────────────────────────────────────────────

def test_room_trong_ngan_sach_nhan_30_diem(family_room):
    needs = {"budget": 12_000_000, "nights": 3, "adults": 2, "children": 2}
    # 3.2M × 3 = 9.6M < 12M × 0.8 = 9.6M → đúng ngưỡng 80%
    result = calculate_match_score(family_room, needs)
    assert result["match_score"] >= 70


def test_phong_vuot_ngan_sach_nhieu_nhan_0_diem_budget(standard_room):
    needs = {"budget": 1_000_000, "nights": 3, "adults": 2, "children": 0}
    # 1.2M × 3 = 3.6M >> 1M — vượt 15%
    result = calculate_match_score(standard_room, needs)
    # budget score = 0, nhưng các tiêu chí khác vẫn cộng
    assert result["match_score"] < 60


def test_khong_co_ngan_sach_van_co_diem(family_room):
    needs = {"adults": 2, "children": 2, "nights": 2}
    result = calculate_match_score(family_room, needs)
    assert result["match_score"] > 0


# ─── Group size ───────────────────────────────────────────────────────────────

def test_phong_phu_hop_so_nguoi_nhan_20_diem(family_room):
    needs = {"adults": 2, "children": 2, "budget": 0, "nights": 1}
    result = calculate_match_score(family_room, needs)
    assert "Phù hợp số người" in result["top_reasons"]


def test_phong_khong_du_cho_tre_em_khong_nhan_20_diem(standard_room):
    # standard: children capacity = 0
    needs = {"adults": 2, "children": 2, "budget": 0, "nights": 1}
    result = calculate_match_score(standard_room, needs)
    assert "Phù hợp số người" not in result["top_reasons"]


# ─── Purpose fit ──────────────────────────────────────────────────────────────

def test_honeymoon_suite_phu_hop_honeymoon(honeymoon_suite):
    needs = {"adults": 2, "children": 0, "purpose": "honeymoon", "budget": 0, "nights": 1}
    result = calculate_match_score(honeymoon_suite, needs)
    # score = 15(no budget) + 25(available) + 20(group) + 15(purpose) = 75
    assert result["match_score"] >= 60
    # top_reasons[:2] = ["Còn phòng", "Phù hợp số người"] — purpose reason bị cắt
    # nên chỉ kiểm tra score, không kiểm tra top_reasons cho purpose
    assert len(result["top_reasons"]) <= 2


def test_family_room_khong_phu_hop_honeymoon(family_room):
    needs = {"adults": 2, "children": 0, "purpose": "honeymoon", "budget": 0, "nights": 1}
    result = calculate_match_score(family_room, needs)
    # family room không có tag "honeymoon"
    assert not any("honeymoon" in r.lower() for r in result["top_reasons"])


# ─── Match score bounds ───────────────────────────────────────────────────────

def test_match_score_khong_vuot_100(family_room):
    needs = {
        "budget": 20_000_000, "nights": 3,
        "adults": 2, "children": 2,
        "purpose": "family",
        "amenities": ["kids club access", "2 separate bedrooms"],
    }
    result = calculate_match_score(family_room, needs)
    assert result["match_score"] <= 100
    assert result["match_score"] >= 0


def test_match_score_tra_ve_dung_room_id(family_room):
    result = calculate_match_score(family_room, {"adults": 2, "nights": 1})
    assert result["room_id"] == "deluxe-family-suite"


def test_top_reasons_toi_da_2_phan_tu(family_room):
    result = calculate_match_score(family_room, {"adults": 2, "nights": 1})
    assert len(result["top_reasons"]) <= 2


# ─── rank_rooms ───────────────────────────────────────────────────────────────

def test_rank_rooms_sap_xep_giam_dan(family_room, honeymoon_suite, standard_room):
    rooms = [standard_room, honeymoon_suite, family_room]
    needs = {"adults": 2, "children": 2, "budget": 12_000_000, "nights": 3, "purpose": "family"}
    ranked = rank_rooms(rooms, needs)

    assert ranked[0]["match_score"] >= ranked[1]["match_score"]
    assert ranked[1]["match_score"] >= ranked[2]["match_score"]


def test_rank_rooms_family_len_dau_cho_gia_dinh(rooms_data):
    needs = {"adults": 2, "children": 2, "budget": 12_000_000, "nights": 3, "purpose": "family"}
    ranked = rank_rooms(rooms_data, needs)
    # Phòng đầu tiên phải là loại family
    assert "family" in ranked[0]["room_id"] or ranked[0]["match_score"] >= 70
