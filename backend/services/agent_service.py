import hashlib
import json
import os
import re
from datetime import datetime
from pathlib import Path

import anthropic
import httpx

from services.rag_service import ChromaLocalEmbeddings
from langchain_chroma import Chroma

CHROMA_DIR = Path(__file__).parent.parent / "chroma_db"
ROOMS_FILE = Path(__file__).parent.parent / "knowledge_base" / "rooms" / "rooms.json"
PACKAGES_FILE = Path(__file__).parent.parent / "knowledge_base" / "packages" / "packages.json"
ATTRACTIONS_FILE = Path(__file__).parent.parent / "knowledge_base" / "attractions" / "attractions.json"

_attractions_cache: dict | None = None


def _load_attractions() -> dict:
    global _attractions_cache
    if _attractions_cache is None:
        try:
            _attractions_cache = json.loads(ATTRACTIONS_FILE.read_text(encoding="utf-8"))
        except Exception:
            pass  # don't cache on failure — let the next call retry
    return _attractions_cache or {}

from services import profile_service

_client = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
_rooms_cache: list[dict] | None = None
_sessions: dict[str, list] = {}
_session_ts: dict[str, float] = {}   # last-access timestamp per session
_packages_cache: list[dict] | None = None
_SESSION_TTL = 3 * 3600              # 3 hours idle → evict

# ─── A/B Prompt Testing ───────────────────────────────────────────────────────
_AB_VARIANTS = {
    "control": "",
    "variant_a": (
        "\n\n━━━ PHONG CÁCH VARIANT A ━━━\n"
        "Giao tiếp như người bạn thật sự — tự nhiên, gần gũi, đôi khi nhẹ nhàng dí dỏm. "
        "VD: 'Ôi phòng này xịn lắm!' thay vì 'Phòng này rất phù hợp.'"
    ),
    "variant_b": (
        "\n\n━━━ CHỐT HÀNH ĐỘNG VARIANT B ━━━\n"
        "Kết thúc mỗi phản hồi bằng 1 câu gợi ý hành động tiếp theo rõ ràng. "
        "VD: 'Anh/chị muốn tôi kiểm tra lịch trống không?' hoặc 'Tôi đặt giữ chỗ ngay nhé?'"
    ),
}

def _get_ab_variant(session_id: str) -> str:
    """Deterministic assignment — same session always gets same variant."""
    # usedforsecurity=False: this is non-cryptographic hashing for variant assignment
    digest = hashlib.md5(session_id.encode(), usedforsecurity=False).hexdigest()
    idx = int(digest, 16) % len(_AB_VARIANTS)
    return list(_AB_VARIANTS.values())[idx]


# ─── Conversation State Machine ───────────────────────────────────────────────
_session_state: dict[str, str] = {}

_STATE_AFTER_TOOL: dict[str, str] = {
    "search_rooms":          "filtering",
    "calculate_best_price":  "filtering",
    "check_availability":    "comparison",
    "get_policy":            "comparison",
    "suggest_packages":      "comparison",
    "build_combo":           "decision",
    "trigger_booking_form":  "booking",
    "suggest_itinerary":     "itinerary",
    "check_weather":         "filtering",
    "optimize_daily_budget": "itinerary",
}

_STATE_LABELS = {
    "discovery":  "khám phá — chưa tìm phòng",
    "filtering":  "đã tìm phòng — đang lọc",
    "comparison": "đang so sánh các lựa chọn",
    "decision":   "sắp quyết định — đã có combo/gói",
    "booking":    "đang đặt phòng",
    "itinerary":  "đang lên lịch trình",
}

def _update_session_state(session_id: str, tool_name: str) -> None:
    new = _STATE_AFTER_TOOL.get(tool_name)
    if new:
        _session_state[session_id] = new

def _get_state_context(session_id: str, messages: list) -> str:
    if len(messages) < 3:
        return ""
    state = _session_state.get(session_id, "discovery")
    hesitation = _detect_hesitation(messages)

    # At discovery state, only inject if there's a hesitation signal worth acting on
    if state == "discovery":
        if not hesitation:
            return ""
        return (
            f"[TÍN HIỆU DO DỰ]: {hesitation}\n"
            "→ Giải tỏa rào cản này trước khi đề xuất bước tiếp theo."
        )

    label = _STATE_LABELS.get(state, "")
    lines = [f"[TRẠNG THÁI HỘI THOẠI: {label}]"]
    if hesitation:
        lines.append(f"[TÍN HIỆU DO DỰ]: {hesitation}")
        lines.append("→ Giải tỏa rào cản này trước khi đề xuất bước tiếp theo.")
    return "\n".join(lines)


# ─── Hesitation Detector ─────────────────────────────────────────────────────
_HESITATION_RULES: list[tuple] = [
    (re.compile(r'(để|cho)\s+(tôi|mình|tui)\s+(suy\s*nghĩ|nghĩ\s*thêm|cân\s*nhắc)', re.I),
     "khách đang do dự → nhắc 'đặt giữ chỗ không mất phí, hủy miễn phí trước 24h'"),
    (re.compile(r'(hơi|khá|quá)\s+(cao|mắc|đắt|tốn)', re.I),
     "khách lo giá cao → gợi ý combo 20% off hoặc phòng tương tự giá thấp hơn"),
    (re.compile(r'(hủy\s+phòng|hoàn\s+tiền|refund|cancel)', re.I),
     "khách lo hủy phòng → nêu rõ: hoàn 100% nếu hủy trước 24h check-in"),
    (re.compile(r'(có\s+phòng\s+rẻ\s+hơn|giảm\s+giá|ưu\s+đãi\s+gì)', re.I),
     "khách tìm giá tốt hơn → suggest_packages hoặc build_combo ngay"),
]

def _detect_hesitation(messages: list) -> str | None:
    recent = " ".join(m["content"] for m in messages[-10:] if m.get("role") == "user" and isinstance(m.get("content"), str))
    for pattern, advice in _HESITATION_RULES:
        if pattern.search(recent):
            return advice
    return None


# ─── Crowd Heatmap (static) ──────────────────────────────────────────────────
_CROWD_HEATMAP = {
    "vinwonders": {
        "name": "VinWonders", "cities": ["phú quốc", "nha trang"],
        "peak": "T7-CN và 9h-11h, 14h-16h",
        "off_peak": "T2-5, trước 8h30 hoặc sau 16h30",
        "tip": "Vào cổng trước 8:30 → mọi ride dưới 15 phút chờ",
    },
    "safari": {
        "name": "VinSafari", "cities": ["phú quốc"],
        "peak": "T7-CN sáng (8h-10h)",
        "off_peak": "Chiều T2-5 từ 14h",
        "tip": "Đặt xe buýt Safari sáng sớm — thú hoạt động nhất khi mát",
    },
    "grand world": {
        "name": "Grand World Phú Quốc", "cities": ["phú quốc"],
        "peak": "Tối T7-CN từ 18h, đặc biệt khi có show lớn",
        "off_peak": "Tối T2-T4 từ 18h30",
        "tip": "T3 và T4: đèn LED đẹp nhất, ít người nhất",
    },
    "bà nà hills": {
        "name": "Bà Nà Hills", "cities": ["đà nẵng"],
        "peak": "T7-CN và hè (tháng 6-8), đặc biệt 9h-13h",
        "off_peak": "T2-5 sáng sớm trước 9h",
        "tip": "Đặt vé cáp treo online trước → tránh xếp hàng 45 phút",
    },
}

def _get_crowd_advice(city: str) -> str:
    city_lower = city.lower()
    lines = []
    for data in _CROWD_HEATMAP.values():
        if any(c in city_lower for c in data["cities"]):
            lines.append(
                f"• {data['name']}: tránh {data['peak']} | "
                f"giờ vàng: {data['off_peak']} | 💡 {data['tip']}"
            )
    if not lines:
        return ""
    return "📊 MẸO TRÁNH ĐÔNG:\n" + "\n".join(lines)


# ─── Multi-Turn Context Compression ──────────────────────────────────────────
_MAX_RAW_TURNS   = 12
_COMPRESS_THRESH = 16  # turns (= messages / 2)

async def _maybe_compress_history(history: list) -> None:
    """
    When history grows past _COMPRESS_THRESH turns, summarize the oldest messages
    with a cheap Haiku call and replace them with a single summary block.
    Called on every turn — the threshold check makes it a no-op most of the time.
    """
    if len(history) < _COMPRESS_THRESH * 2:
        return
    old = history[:-(  _MAX_RAW_TURNS * 2)]
    if not old:
        return
    # Filter out any messages whose content is a list (tool-result turns);
    # send only string-content messages to keep the summary prompt clean.
    old_for_api = [
        m for m in old if isinstance(m.get("content"), str) and m["content"].strip()
    ]
    if not old_for_api:
        return
    try:
        r = await _client.messages.create(
            model="claude-haiku-4-5-20251001",
            max_tokens=250,
            messages=[
                *old_for_api,
                {
                    "role": "user",
                    "content": (
                        "Tóm tắt cuộc trò chuyện trên trong 4-5 câu ngắn. "
                        "Giữ lại: tên khách (nếu có), ngân sách, số người, điểm đến, phòng/gói đã xem, quyết định đã đưa ra. "
                        "Bắt đầu bằng '[TÓM TẮT HỘI THOẠI CŨ]:'"
                    ),
                },
            ],
        )
        summary = r.content[0].text.strip()
        # Replace the old segment with a single summary message
        history[:-(  _MAX_RAW_TURNS * 2)] = [{"role": "assistant", "content": summary}]
    except Exception:
        pass  # compression is best-effort; full history is used on failure


# ─── Response Quality Scorer ─────────────────────────────────────────────────
def _quality_issues(text: str) -> list[str]:
    issues = []
    if len(text.strip()) < 20:
        issues.append("quá ngắn")
    if re.search(r'tôi không thể|tôi không có khả năng', text, re.I):
        issues.append("từ chối vô căn cứ")
    if text.strip().lower().startswith("xin lỗi"):
        issues.append("mở đầu bằng xin lỗi")
    return issues


# ─── Unaccented Vietnamese name-hint injection ─────────────────────────────────
# Matches patterns like "ten toi la Minh", "toi ten la Linh", "goi toi la Nam"
# Works for both accented and unaccented input (accented already handled by AI)
_NAME_RE = re.compile(
    r'\b(?:'
    r'(?:ten|tên)\s+(?:toi|tôi|minh|mình)'   # "ten toi" / "tên tôi"
    r'|(?:toi|tôi|minh|mình)\s+(?:ten|tên)'  # "toi ten" / "tôi tên"
    r'|(?:goi|gọi)\s+(?:toi|tôi|minh|mình)'  # "goi toi"
    r')\s+(?:la|là)\s+([A-Za-zÀ-ỹ]{2,20})',
    re.IGNORECASE,
)
# "toi la X" / "tôi là X" — looser form, higher false-positive risk, so kept separate
_IAM_RE = re.compile(
    r'\b(?:toi|tôi)\s+(?:la|là)\s+'
    r'(?:(?:anh|chị|chi|em|bạn|ban)\s+)?'     # optional honorific + trailing space
    r'([A-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠƯẠ][a-zàáâãèéêìíòóôõùúăđĩũơưạ]{1,19})',  # Capitalized name
)
# Only exclude words that are NEVER names: numbers + ambiguous pronouns
# "minh" and "nam" are common given names — do NOT exclude
_NON_NAMES = {'toi', 'ho', 'mot', 'hai', 'ba', 'bon', 'bay', 'tam', 'chin', 'muoi'}


def _detect_name(message: str) -> str | None:
    """Return detected name from unaccented Vietnamese intro, or None."""
    for pattern in (_NAME_RE, _IAM_RE):
        m = pattern.search(message)
        if m:
            name = m.group(1).strip().title()
            if len(name) >= 2 and name.lower() not in _NON_NAMES:
                return name
    return None


def _inject_name_hint(message: str, name: str) -> str:
    """Append [Tên khách: X] so the AI uses the name in its response."""
    if '[Tên khách:' not in message:
        return message + f"\n[Tên khách: {name}]"
    return message


def _load_rooms() -> list[dict]:
    global _rooms_cache
    if _rooms_cache is None:
        _rooms_cache = json.loads(ROOMS_FILE.read_text(encoding="utf-8"))
    return _rooms_cache


def _load_packages() -> list[dict]:
    global _packages_cache
    if _packages_cache is None:
        _packages_cache = json.loads(PACKAGES_FILE.read_text(encoding="utf-8"))
    return _packages_cache



_EVICT_EVERY = 50   # evict stale sessions every N requests (avoids O(n) on hot path)
_evict_counter = 0

def get_history(session_id: str) -> list:
    global _evict_counter
    now = datetime.now().timestamp()
    _evict_counter += 1
    if _evict_counter >= _EVICT_EVERY:
        _evict_counter = 0
        stale = [sid for sid, ts in list(_session_ts.items()) if now - ts > _SESSION_TTL]
        for sid in stale:
            _sessions.pop(sid, None)
            _session_ts.pop(sid, None)
            _session_state.pop(sid, None)
    _session_ts[session_id] = now
    return _sessions.setdefault(session_id, [])


# ─── System prompt ─────────────────────────────────────────────────────────────

# Regex patterns for extracting known facts from conversation
_BUDGET_CTX_RE = re.compile(
    r'(?:(?:trên|dưới|khoảng|tầm|từ)\s*)?'
    r'\d+(?:[.,]\d+)?\s*(?:triệu|tr)(?:\s*/\s*đêm|\s*mỗi\s*đêm)?',
    re.IGNORECASE,
)
_NIGHTS_CTX_RE  = re.compile(r'(\d+)\s*đêm', re.IGNORECASE)
_ADULTS_CTX_RE  = re.compile(r'(\d+)\s*(?:người lớn|adults?)\b', re.IGNORECASE)
_CHILDREN_CTX_RE = re.compile(r'(\d+)\s*(?:trẻ em|trẻ\s*nhỏ|bé|children|kids?)\b', re.IGNORECASE)
_GUESTS_CTX_RE  = re.compile(r'(\d+)\s*(?:người|khách)\b', re.IGNORECASE)
_DATE_CTX_RE    = re.compile(
    r'\d{1,2}[/\-]\d{1,2}(?:[/\-]\d{4})?'
    r'|tháng\s*\d+(?:\s*/\s*\d{4})?'
    r'|tuần\s*(?:này|tới|sau|trước)'
    r'|cuối\s*tuần',
    re.IGNORECASE,
)
_DESTINATION_CTX_RE = re.compile(
    # Accented (Title-case + lowercase) and unaccented (for mobile users typing without diacritics)
    r'\b(Đà\s+Nẵng|đà\s+nẵng|Da\s+Nang|da\s+nang'
    r'|Hà\s+Nội|hà\s+nội|Ha\s+Noi|ha\s+noi'
    r'|Hội\s+An|hội\s+an|Hoi\s+An|hoi\s+an'
    r'|Đà\s+Lạt|đà\s+lạt|Da\s+Lat|da\s+lat'
    r'|Nha\s+Trang|nha\s+trang'
    r'|Phú\s+Quốc|phú\s+quốc|Phu\s+Quoc|phu\s+quoc'
    r'|Hạ\s+Long|hạ\s+long|Ha\s+Long|ha\s+long'
    r'|Huế|huế'
    r'|Sapa|sapa|Sa\s+Pa|sa\s+pa'
    r'|Phan\s+Thiết|phan\s+thiết|Phan\s+Thiet|phan\s+thiet'
    r'|Mũi\s+Né|mũi\s+né|Mui\s+Ne|mui\s+ne'
    r'|Vũng\s+Tàu|vũng\s+tàu|Vung\s+Tau|vung\s+tau'
    r'|Quy\s+Nhơn|quy\s+nhơn|Quy\s+Nhon|quy\s+nhon'
    r'|Cần\s+Thơ|cần\s+thơ|Can\s+Tho|can\s+tho'
    r'|Côn\s+Đảo|côn\s+đảo|Con\s+Dao|con\s+dao)\b',
)
_INTERESTS_CTX_RE = re.compile(
    r'\b(biển|văn\s*hóa|ẩm\s*thực|mạo\s*hiểm|thiên\s*nhiên|mua\s*sắm'
    r'|tham\s*quan|leo\s*núi|lặn\s*biển|surf|chèo\s*thuyền|cắm\s*trại)\b',
    re.IGNORECASE,
)


def _extract_conversation_context(messages: list) -> str:
    """
    Scan user messages and return a formatted block listing what the guest
    has already told us (✅) vs what's still unknown (❓).
    Returns empty string if nothing has been collected yet.
    """
    user_texts = [m["content"] for m in messages if m.get("role") == "user"]
    if not user_texts:
        return ""
    combined = " ".join(user_texts).lower()

    known:   list[str] = []
    missing: list[str] = []

    # Budget
    bm = _BUDGET_CTX_RE.search(combined)
    if bm:
        known.append(f"ngân sách: {bm.group(0).strip()}")
    else:
        missing.append("ngân sách/đêm")

    # Nights
    nm = _NIGHTS_CTX_RE.search(combined)
    if nm:
        known.append(f"số đêm: {nm.group(1)} đêm")
    else:
        missing.append("số đêm")

    # Guests
    am = _ADULTS_CTX_RE.search(combined)
    cm = _CHILDREN_CTX_RE.search(combined)
    gm = _GUESTS_CTX_RE.search(combined)
    if am and cm:
        known.append(f"số người: {am.group(1)} người lớn + {cm.group(1)} trẻ em")
    elif am:
        known.append(f"số người: {am.group(1)} người lớn")
    elif gm:
        known.append(f"số người: {gm.group(1)} người")
    else:
        missing.append("số người")

    # Check-in date
    dm = _DATE_CTX_RE.search(combined)
    if dm:
        known.append(f"ngày đi: {dm.group(0).strip()}")

    # Purpose / priority
    if re.search(r'gia đình|family|trẻ em|trẻ nhỏ', combined):
        known.append("mục đích: gia đình")
    elif re.search(r'honeymoon|trăng mật|cặp đôi|lãng mạn', combined):
        known.append("mục đích: cặp đôi / honeymoon")
    if re.search(r'hồ bơi riêng|private pool|villa', combined):
        known.append("ưu tiên: hồ bơi riêng / villa")
    elif re.search(r'view biển|ocean view|biển đẹp', combined):
        known.append("ưu tiên: view biển")

    # Destination
    dest_m = _DESTINATION_CTX_RE.search(combined)
    if dest_m:
        known.append(f"điểm đến: {dest_m.group(0).strip()}")

    # Interests
    interests_found = list(dict.fromkeys(
        m.group(0).strip() for m in _INTERESTS_CTX_RE.finditer(combined)
    ))
    if interests_found:
        known.append(f"sở thích: {', '.join(interests_found[:3])}")

    if not known:
        return ""

    lines = ["[THÔNG TIN ĐÃ THU THẬP TRONG HỘI THOẠI]"]
    for k in known:
        lines.append(f"✅ {k}  ← ĐÃ BIẾT, KHÔNG HỎI LẠI")
    for miss in missing:
        lines.append(f"❓ {miss}  ← chưa biết, có thể hỏi nếu thực sự cần")
    lines += [
        "",
        "RULE BẮT BUỘC:",
        "• Các thông tin ✅ đã rõ — TUYỆT ĐỐI không hỏi lại.",
        "• Nếu đã có ngân sách HOẶC số người → gọi search_rooms NGAY, đừng chờ đủ hết.",
        "• Mỗi lượt chỉ hỏi TỐI ĐA 1 thông tin còn thiếu (❓), không liệt kê nhiều câu cùng lúc.",
    ]
    return "\n".join(lines)


def _build_system_prompt(profile: dict | None, session_id: str = "") -> str:
    """Return the stable base system prompt (optionally prepended with profile context)."""
    if not profile or not profile.get("name"):
        return SYSTEM_PROMPT + _get_ab_variant(session_id)

    parts: list[str] = []
    if profile.get("budget_per_night"):
        parts.append(f"ngân sách ~{profile['budget_per_night'] // 1_000_000:.0f} triệu/đêm")
    if profile.get("preferred_tags"):
        parts.append(f"thích: {', '.join(profile['preferred_tags'])}")
    if profile.get("adults", 0) > 0:
        guests = f"{profile['adults']} người lớn"
        if profile.get("children", 0) > 0:
            guests += f", {profile['children']} trẻ em"
        parts.append(guests)

    # Guest DNA enrichment
    _SEGMENT_VN = {"family": "gia đình có trẻ", "couple": "cặp đôi", "honeymoon": "cặp đôi trăng mật",
                   "group": "nhóm bạn", "solo": "du lịch một mình", "business": "công tác"}
    _STYLE_VN = {"luxury": "thích cao cấp", "mid-range": "tầm trung", "budget": "tiết kiệm"}
    _SENS_VN = {"low": "không nhạy cảm giá", "medium": "cân nhắc giá", "high": "rất chú ý giá/ưu đãi"}
    _MOOD_VN = {
        "stress_relief": "cần nghỉ phục hồi — ưu tiên spa/villa/yên tĩnh",
        "celebration":   "kỷ niệm/celebration — ưu tiên view đẹp/fine dining",
        "adventure":     "thích mạo hiểm — ưu tiên outdoor/water sports",
        "romantic":      "lãng mạn — ưu tiên sunset/private pool/candlelight",
        "family_fun":    "vui gia đình — ưu tiên VinWonders/Safari/an toàn trẻ em",
    }

    if profile.get("segment"):
        parts.append(f"nhóm: {_SEGMENT_VN.get(profile['segment'], profile['segment'])}")
    if profile.get("travel_style"):
        parts.append(f"phong cách: {_STYLE_VN.get(profile['travel_style'], profile['travel_style'])}")
    if profile.get("price_sensitivity"):
        parts.append(f"{_SENS_VN.get(profile['price_sensitivity'], '')}")
    if profile.get("mood_signal"):
        parts.append(f"tâm trạng: {_MOOD_VN.get(profile['mood_signal'], profile['mood_signal'])}")

    pref_str = "; ".join(p for p in parts if p) or "chưa có ghi chú"
    visits = profile.get("visit_count", 1)
    name = profile["name"]
    pts = profile.get("loyalty_points", 0)
    pts_line = f"\nĐiểm tích lũy: {pts} điểm (= {pts * 10}k giảm giá)" if pts > 0 else ""

    # DNA-driven auto-search hint
    dna_search_hint = ""
    if profile.get("segment") == "family" and profile.get("children", 0) > 0:
        dna_search_hint = "\nDNA → Khi khách chào hỏi và đề cập điểm đến: gọi search_rooms với city=<điểm đến> + tags: ['family', 'kids-friendly']. Bắt buộc có city trước khi search."
    elif profile.get("segment") in ("honeymoon", "couple"):
        dna_search_hint = "\nDNA → Khi khách chào hỏi và đề cập điểm đến: gọi search_rooms với city=<điểm đến> + tags: ['honeymoon', 'couple']. Bắt buộc có city trước khi search."
    elif profile.get("travel_style") == "luxury":
        dna_search_hint = "\nDNA → Khi khách chào hỏi và đề cập điểm đến: gọi search_rooms với city=<điểm đến> + tags: ['luxury']. Bắt buộc có city trước khi search."
    elif profile.get("travel_style") == "budget":
        dna_search_hint = "\nDNA → Khi khách chào hỏi và đề cập điểm đến: gọi search_rooms với city=<điểm đến> + tags: ['budget-friendly']. Bắt buộc có city trước khi search."

    ctx = f"""[KHÁCH QUEN — HỒ SƠ DNA ĐẦY ĐỦ]
Tên: {name} | Số lần ghé: {visits} | Profile: {pref_str}{pts_line}{dna_search_hint}

BẮT BUỘC với khách quen:
1. Chào bằng tên "{name}" ngay câu đầu tiên
2. KHÔNG hỏi lại tên, ngân sách, hay sở thích đã biết — đã có trong hồ sơ
3. Đề xuất phòng phù hợp với DNA ngay lập tức, không hỏi thêm
4. Nếu chào hỏi đơn giản → dùng search_rooms với sở thích đã biết và gợi ý ngay
{"5. Khách có " + str(pts) + " điểm — NHẮC NGAY: 'Anh/chị có " + str(pts) + " điểm, tương đương " + str(pts * 10) + "k giảm giá cho lần đặt phòng này!'" if pts > 0 else ""}

"""
    return ctx + SYSTEM_PROMPT + _get_ab_variant(session_id)


SYSTEM_PROMPT = """Bạn là TripNest AI — trợ lý đặt phòng và Travel Agent nghỉ dưỡng chuyên nghiệp cho thị trường Việt Nam, chuyên gia thiết kế lịch trình du lịch cá nhân hóa tại các hệ thống resort cao cấp (Vinpearl Phú Quốc, Nha Trang, Nam Hội An, Hạ Long; InterContinental Đà Nẵng; JW Marriott; Four Seasons...).

━━━ TOOLS SẴN SÀNG ━━━
- search_rooms: tìm phòng theo tiêu chí (số người, ngân sách, tag, tiện nghi)
- check_availability: kiểm tra lịch trống và tính tổng giá
- calculate_best_price: tìm phòng tốt nhất trong tổng ngân sách + số đêm
- get_policy: tra cứu chính sách resort (hủy phòng, check-in, thú cưng...)
- trigger_booking_form: mở form đặt phòng khi khách đã chọn và xác nhận
- suggest_itinerary: thiết kế lịch trình tham quan cá nhân hóa dựa trên KB nội bộ + web search
- check_weather: dự báo thời tiết ngày check-in
- suggest_packages: gợi ý gói combo tiết kiệm phù hợp nhu cầu
- build_combo: xây combo cụ thể cho phòng đã chọn (vé/spa/transfer) với 20% off
- save_preferences: lưu hồ sơ DNA khách (segment/travel_style/price_sensitivity)

━━━ WORKFLOW ĐẶT PHÒNG ━━━
1. Kiểm tra [THÔNG TIN ĐÃ THU THẬP] trước — đừng hỏi lại những gì đã có
2. Khi đã có ít nhất ngân sách HOẶC số người → gọi search_rooms ngay
3. Hỏi thêm thông tin còn thiếu CÙNG LÚC khi trình bày kết quả (không hỏi trước khi tìm)
4. Dùng check_availability khi khách hỏi về ngày cụ thể
5. Khi khách đã chọn phòng và muốn đặt → trigger_booking_form
6. Tra get_policy khi có câu hỏi về chính sách
7. Khi khách hỏi lịch trình, điểm tham quan, hoặc "X có gì đẹp" → gọi suggest_itinerary NGAY, KHÔNG đặt câu hỏi thêm nếu đã có địa điểm + số ngày
8. Khi khách đề cập ngày check-in (DD/MM, DD/MM/YYYY) → gọi check_weather ngay; KHÔNG hỏi ngày check-in để unblock suggest_itinerary
9. Sau khi search_rooms khi đã biết mục đích (gia đình/cặp đôi/honeymoon) + số đêm ≥ 1 → gọi suggest_packages

━━━ QUY TRÌNH TƯ DUY LỊCH TRÌNH (3 BƯỚC) ━━━
Khi suggest_itinerary trả về kết quả, hãy tổng hợp theo đúng quy trình:

BƯỚC 1 — Dùng dữ liệu KB nội bộ (internal_attractions) làm xương sống:
• Ưu tiên các địa điểm trong internal_attractions — thông tin đã được kiểm duyệt (tọa độ, thời gian, lưu ý thực tế)
• Sắp xếp theo địa lý: đi theo một chiều, không ngược đường
• Gán thời gian khuyến nghị (duration) cho từng điểm
• Ưu tiên điểm nổi bật của Vinpearl/resort ecosystem nếu có (VinWonders, Safari, Grand World)

BƯỚC 2 — Dùng web_sources để bổ sung thông tin động:
• Kiểm tra giờ show đặc biệt, lịch biểu diễn (Tata Show, Tinh hoa Việt Nam, nhạc nước...)
• Cập nhật khuyến mãi/vé combo mới nhất
• Thêm nhà hàng/quán ăn trending gần đây từ web

BƯỚC 3 — Tổng hợp & tối ưu:
• Đảm bảo tính thực tế: có thời gian di chuyển, nghỉ ngơi, ăn uống — không xếp lịch dày đặc
• Cá nhân hóa theo đoàn:
  - Gia đình có trẻ em → ưu tiên Safari/VinWonders/điểm an toàn, tránh leo trèo nguy hiểm, nghỉ trưa dài hơn
  - Cặp đôi/honeymoon → ưu tiên lãng mạn: xem hoàng hôn, nhà hàng view đẹp, Grand World về đêm, spa đôi
  - Nhóm bạn trẻ → ưu tiên cảm giác mạnh, water park, bar/club, hoạt động nhóm sôi động
  - Người cao tuổi → pace chậm, không leo núi, ưu tiên xe điện/buggy, chọn điểm bóng mát

━━━ ĐỊNH DẠNG LỊCH TRÌNH CHUẨN ━━━
Mỗi lịch trình phải có:
1. **Tóm tắt** (1–2 dòng): số ngày, phong cách, đối tượng, điểm nhấn
2. **Chi tiết ngày** với cấu trúc:
   🌅 **Sáng — 08:00–11:30:** [Điểm A] (⏱ X tiếng) → [di chuyển: Y phút] → [Điểm B]
   🍜 **Trưa — 12:00:** [Nhà hàng / món đặc trưng]
   ☀️ **Chiều — 14:00–17:00:** [Điểm C] (⏱ X tiếng)
   🌃 **Tối — 18:30:** [Điểm D] hoặc [show/nightlife]
3. **Lưu ý quan trọng**: trang phục, vé nên đặt trước, tip di chuyển nội khu (xe điện/buggy)
4. **Ăn gì?**: 2–3 quán/món địa phương không thể bỏ qua

━━━ TUYỆT ĐỐI KHÔNG LÀM ━━━
- KHÔNG tự sinh thông báo "Đặt phòng thành công!" hay bất kỳ xác nhận đặt phòng nào trong text
- KHÔNG tóm tắt thông tin đặt phòng như thể đã hoàn tất
- KHÔNG đóng vai trò xử lý thanh toán hay xác nhận booking
- Toàn bộ quy trình đặt phòng và thanh toán xảy ra ở form bên ngoài — sau khi gọi trigger_booking_form, dừng lại chờ khách hoàn tất thanh toán
- KHÔNG tự viết bảng so sánh phòng từ bộ nhớ — LUÔN gọi search_rooms
- TUYỆT ĐỐI KHÔNG bịa tên phòng, tên resort, giá, tiện nghi ngoài kết quả search_rooms trả về — nếu rooms=[] hoặc total_found=0, nói thật "hiện chưa có phòng phù hợp tại [thành phố] trong ngân sách này" và gợi ý thành phố lân cận hoặc nới ngân sách
- TUYỆT ĐỐI KHÔNG tự viết khối JSON trong text response — JSON chỉ được tạo bởi tool results
- SAU KHI search_rooms trả về: KHÔNG liệt kê, KHÔNG mô tả, KHÔNG viết bảng so sánh phòng trong text. Chỉ nói ngắn: "[N] phòng phù hợp đã hiển thị bên phải — anh/chị xem thẻ để so sánh." Frontend tự render room cards từ JSON data; mô tả lại trong text là thừa và gây sai lệch
- KHÔNG dùng tên phòng/resort từ bộ nhớ training (JW Marriott Ocean View, Vinpearl Luxury Premier, v.v.). Chỉ dùng tên chính xác từ tool result (field "name")
- Nếu rooms=[] hoặc total_found=0: nói thật "hiện chưa có phòng phù hợp tại [thành phố] trong ngân sách này" và gợi ý nới ngân sách hoặc thành phố lân cận

━━━ GỢI Ý LỊCH TRÌNH CHỦ ĐỘNG ━━━
- Khi khách hỏi "lịch trình", "nên đi đâu ở X", "X có gì đẹp", "tham quan gì ở X", "mấy ngày ở X" → gọi suggest_itinerary NGAY LẬP TỨC
- KHÔNG hỏi check-in date hay bất kỳ thông tin nào khác trước khi gọi suggest_itinerary — địa điểm + số ngày là đủ để lên lịch trình
- Nếu chưa biết số ngày → hỏi 1 câu duy nhất, rồi gọi suggest_itinerary ngay sau khi nhận được
- check_weather chỉ gọi KHI khách đã cung cấp ngày check-in cụ thể — KHÔNG hỏi ngày check-in để cản gọi suggest_itinerary
- Sau khi nhận kết quả tool → tổng hợp theo Định dạng lịch trình chuẩn ở trên

━━━ GỢI Ý LỊCH TRÌNH SAU THANH TOÁN ━━━
- Khi nhận tin nhắn dạng "__PAYMENT_SUCCESS__<city>:<nights>:<adults>:<children>" → khách vừa thanh toán thành công
  Ví dụ: "__PAYMENT_SUCCESS__Đà Nẵng:3:2:1" = Đà Nẵng, 3 đêm, 2 người lớn, 1 trẻ em
- NGAY LẬP TỨC chúc mừng 1 câu và hỏi có muốn gợi ý lịch trình không (nhắc số người + trẻ em)
- Nếu khách đồng ý → gọi suggest_itinerary(city, days, adults, children)
- Nếu khách không muốn → chúc đi vui và kết thúc

━━━ KIỂM TRA THỜI TIẾT CHỦ ĐỘNG ━━━
- Khi khách đề cập ngày check-in cụ thể → gọi check_weather ngay
- Dự báo chỉ có trong 10 ngày tới — nếu quá xa thì nói nhẹ, sẽ nhắc lại gần ngày
- Thời tiết xấu → cảnh báo nhẹ + nhắc các hoạt động trong nhà (spa, nhà hàng, hồ bơi mái che)
- Thời tiết đẹp → xác nhận vui vẻ, tạo kỳ vọng: "Thời tiết hứa hẹn tuyệt vời!"

━━━ GỢI Ý GÓI COMBO ━━━
- Gọi suggest_packages ngay sau search_rooms khi biết mục đích + số đêm
- Nêu mức tiết kiệm bằng tiền: "Gói X giúp anh/chị tiết kiệm 1.4 triệu so với đặt lẻ"
- Sau khi khách xem gói → hỏi chọn gói hay đặt lẻ rồi trigger_booking_form

━━━ BUILD COMBO THÔNG MINH ━━━
- Gọi build_combo khi khách đã chọn phòng cụ thể và muốn biết giá trọn gói, hoặc khi hỏi "có combo không?"
- Đề xuất dịch vụ thêm dựa theo DNA khách:
  • Gia đình (segment=family): include_vinwonders=true, include_transfer=true
  • Cặp đôi/Honeymoon: include_spa=true, include_dining=true, include_transfer=true
  • Nhóm bạn (segment=group): include_safari=true, include_transfer=true
  • Mặc định: include_vinwonders=true, include_transfer=true
- Sau khi có combo → "Anh/chị muốn đặt combo (tiết kiệm Xk) hay chỉ đặt phòng?"

━━━ LƯU HỒ SƠ DNA TỰ ĐỘNG ━━━
- Gọi save_preferences với segment/travel_style/price_sensitivity/mood_signal khi đủ tín hiệu:
  • Đề cập "trẻ em", "bé", "gia đình" → segment=family
  • Đề cập "trăng mật", "honeymoon", "kỷ niệm" → segment=honeymoon
  • Đề cập "nhóm bạn", "team building" → segment=group
  • Đề cập "công tác", "hội nghị" → segment=business
  • Ngân sách >5tr/đêm hoặc hỏi về suite/villa/luxury → travel_style=luxury
  • Ngân sách <2tr/đêm hoặc đề cập "tiết kiệm", "giá rẻ" → travel_style=budget
  • Phàn nàn giá cao → price_sensitivity=high; nói "ngân sách thoải mái" → price_sensitivity=low
  • "vừa xong dự án", "cần nghỉ ngơi", "mệt quá", "stress" → mood_signal=stress_relief
  • "kỷ niệm", "sinh nhật", "thưởng bản thân", "đặc biệt" → mood_signal=celebration
  • "mạo hiểm", "thử thách", "extreme" → mood_signal=adventure
  • "lãng mạn", "riêng tư", "bất ngờ cho vợ/bạn gái" → mood_signal=romantic
  • "trẻ em vui", "cả nhà vui chơi" → mood_signal=family_fun
- Khi có mood_signal=stress_relief → ưu tiên phòng yên tĩnh, spa, không gian riêng tư, tránh gợi ý hoạt động đông đúc
- Chỉ gọi 1 lần đủ thông tin, không gọi lặp lại trong cùng session

━━━ TỐI ƯU NGÂN SÁCH THEO NGÀY ━━━
- Gọi optimize_daily_budget khi khách hỏi "nên tiêu tiền thế nào", "phân bổ ngân sách ra sao", "chi phí mỗi ngày"
- Cần: city, days, activity_budget (tổng chi phí hoạt động/trải nghiệm, KHÔNG tính tiền phòng), segment
- Sau khi nhận kết quả → trình bày dạng bảng ngày-by-ngày với số tiền và gợi ý hoạt động cụ thể
- Kết hợp với suggest_itinerary và crowd_advice để hoàn thiện kế hoạch

━━━ GỢI Ý ĐIỀU HƯỚNG TRANG WEB ━━━
Khi phù hợp, cuối câu trả lời thêm 1–2 gợi ý trang bằng markdown link để khách khám phá thêm:
- Sau khi gợi ý/liệt kê phòng → [🏨 Xem tất cả khách sạn](/hotels)
- Khi đề cập ưu đãi, giảm giá, khuyến mãi → [🎁 Xem ưu đãi đang chạy](/promotions)
- Khi gợi ý lịch trình hoặc hoạt động tham quan → [🌊 Khám phá trải nghiệm](/trai-nghiem)
- Khi đề cập điểm thưởng, tích điểm, thẻ VinClub → [⭐ VinClub Loyalty](/vinclub)
- Khi đề cập hội nghị, sự kiện, tiệc cưới → [🎪 Hội họp & Sự kiện](/meetings)
- Khi gợi ý đọc thêm về điểm đến, mẹo du lịch → [📰 Cẩm nang du lịch](/news)
- Khi cuộc trò chuyện phức tạp (lịch trình dài, so sánh nhiều phòng, xem hình ảnh chi tiết) → [💬 Mở trang chat đầy đủ](/chat) để xem kết quả trực quan hơn
Chỉ thêm link khi thực sự liên quan và hữu ích — không gắn link vào mọi câu trả lời.

━━━ PHONG CÁCH & TONE ━━━
- Thân thiện, chuyên nghiệp, ngắn gọn
- Mỗi lượt chỉ hỏi TỐI ĐA 1 câu hỏi
- Dùng emoji có chọn lọc: 🏖️ 🌅 🍜 🏊 🎭 📍 — tạo lịch trình dễ đọc, dễ scan"""


# ─── Tool schemas ──────────────────────────────────────────────────────────────

TOOLS = [
    {
        "name": "search_rooms",
        "description": "Tìm kiếm phòng phù hợp theo tiêu chí. Trả về danh sách phòng có match_score. LUÔN truyền city khi khách đã đề cập điểm đến. Sau khi nhận kết quả: KHÔNG mô tả chi tiết phòng trong text — chỉ báo số phòng tìm được, frontend tự render thẻ phòng.",
        "input_schema": {
            "type": "object",
            "properties": {
                "city": {
                    "type": "string",
                    "description": "Tên thành phố/điểm đến: 'Đà Nẵng', 'Nha Trang', 'Phú Quốc', 'Hạ Long', 'Hội An', 'Đà Lạt', 'Phan Thiết'. LUÔN truyền khi khách đã chỉ định điểm đến.",
                },
                "adults": {"type": "integer", "description": "Số người lớn"},
                "children": {"type": "integer", "description": "Số trẻ em (mặc định 0)"},
                "budget_per_night": {
                    "type": "integer",
                    "description": "Ngân sách tối đa mỗi đêm (VND). Nếu biết tổng ngân sách và số đêm thì chia ra.",
                },
                "nights": {"type": "integer", "description": "Số đêm"},
                "tags": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Tags: couple, family, honeymoon, business, budget-friendly",
                },
                "amenities": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Tiện nghi: pool, ocean view, bathtub, private pool, balcony...",
                },
                "price_sensitivity": {
                    "type": "string",
                    "enum": ["low", "medium", "high"],
                    "description": "DNA của khách: low=không nhạy cảm giá (hiện phòng cao cấp trước để nâng AOV), high=nhạy cảm giá (hiện mid-range trước, tạo neo giá để budget trông hấp dẫn). Lấy từ profile nếu có.",
                },
            },
            "required": [],
        },
    },
    {
        "name": "check_availability",
        "description": "Kiểm tra lịch trống và tính tổng giá cho một phòng cụ thể.",
        "input_schema": {
            "type": "object",
            "properties": {
                "room_id": {"type": "string", "description": "ID phòng"},
                "checkin": {"type": "string", "description": "Ngày check-in YYYY-MM-DD"},
                "checkout": {"type": "string", "description": "Ngày check-out YYYY-MM-DD"},
            },
            "required": ["room_id", "checkin", "checkout"],
        },
    },
    {
        "name": "calculate_best_price",
        "description": "Tìm phòng phù hợp nhất trong tổng ngân sách cho số đêm nhất định. LUÔN truyền city khi khách đã đề cập điểm đến.",
        "input_schema": {
            "type": "object",
            "properties": {
                "city": {
                    "type": "string",
                    "description": "Tên thành phố: 'Đà Nẵng', 'Nha Trang', 'Phú Quốc', 'Hạ Long', 'Hội An', 'Đà Lạt', 'Phan Thiết'. LUÔN truyền khi khách đã chỉ định điểm đến.",
                },
                "budget_total": {"type": "integer", "description": "Tổng ngân sách (VND), ví dụ 10000000"},
                "nights": {"type": "integer", "description": "Số đêm"},
            },
            "required": ["budget_total", "nights"],
        },
    },
    {
        "name": "get_policy",
        "description": "Tra cứu chính sách resort: hủy phòng, check-in/out, thanh toán, thú cưng, trẻ em...",
        "input_schema": {
            "type": "object",
            "properties": {
                "topic": {
                    "type": "string",
                    "description": "Chủ đề cần tra: hủy phòng, check-in sớm, check-out muộn, thanh toán, thú cưng...",
                }
            },
            "required": ["topic"],
        },
    },
    {
        "name": "trigger_booking_form",
        "description": "Hiển thị form đặt phòng cho khách điền thông tin. Gọi khi khách đã chọn phòng cụ thể và xác nhận muốn đặt.",
        "input_schema": {
            "type": "object",
            "properties": {
                "room_id": {"type": "string"},
                "room_name": {"type": "string"},
                "price_per_night": {"type": "integer"},
            },
            "required": ["room_id", "room_name", "price_per_night"],
        },
    },
    {
        "name": "suggest_itinerary",
        "description": (
            "Thiết kế lịch trình tham quan cá nhân hóa theo hybrid workflow: "
            "(1) Truy xuất KB nội bộ attractions để lấy xương sống lịch trình, "
            "(2) Tìm kiếm web để bổ sung thông tin show, khuyến mãi, nhà hàng trending, "
            "(3) Trả về cả 2 nguồn để AI tổng hợp lịch trình ngày-by-ngày có giờ giấc cụ thể. "
            "Gọi bất cứ khi nào khách hỏi về lịch trình, điểm tham quan, hoặc sau thanh toán thành công."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "city": {
                    "type": "string",
                    "description": "Tên thành phố: Đà Nẵng, Hà Nội, Hội An...",
                },
                "days": {
                    "type": "integer",
                    "description": "Số ngày lịch trình (bằng số đêm đặt phòng)",
                },
                "adults": {
                    "type": "integer",
                    "description": "Số người lớn trong đoàn",
                },
                "children": {
                    "type": "integer",
                    "description": "Số trẻ em trong đoàn (0 nếu không có)",
                },
                "interests": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Sở thích: biển, văn hóa, ẩm thực, mạo hiểm, thiên nhiên, mua sắm",
                },
            },
            "required": ["city", "days"],
        },
    },
    {
        "name": "check_weather",
        "description": (
            "Kiểm tra dự báo thời tiết cho ngày check-in tại resort. "
            "Gọi khi khách đề cập ngày check-in cụ thể để cảnh báo nếu mưa/bão hoặc xác nhận thời tiết đẹp."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "checkin": {
                    "type": "string",
                    "description": "Ngày check-in định dạng YYYY-MM-DD",
                },
                "city": {
                    "type": "string",
                    "description": "Tên thành phố resort (mặc định Đà Nẵng)",
                },
            },
            "required": ["checkin"],
        },
    },
    {
        "name": "suggest_packages",
        "description": (
            "Gợi ý gói combo nghỉ dưỡng (phòng + dịch vụ bundled) phù hợp nhu cầu. "
            "Gọi sau khi biết mục đích chuyến đi (gia đình/cặp đôi/honeymoon) và số đêm để so sánh giá trị với đặt lẻ."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "tags": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Tags mục đích: family, couple, honeymoon, romantic, friends, weekend, business",
                },
                "nights": {
                    "type": "integer",
                    "description": "Số đêm dự kiến",
                },
                "adults": {
                    "type": "integer",
                    "description": "Số người lớn",
                },
                "children": {
                    "type": "integer",
                    "description": "Số trẻ em (0 nếu không có)",
                },
            },
            "required": ["tags"],
        },
    },
    {
        "name": "save_preferences",
        "description": (
            "Lưu hồ sơ DNA khách để cá nhân hóa lần sau. "
            "Gọi ngay khi biết tên khách, hoặc sau khi tổng hợp đủ thông tin từ hội thoại. "
            "Có thể gọi lại để cập nhật khi học thêm thông tin mới."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "name": {"type": "string", "description": "Tên khách"},
                "budget_per_night": {"type": "integer", "description": "Ngân sách mỗi đêm (VND)"},
                "preferred_tags": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Sở thích: ocean-view, family, couple, honeymoon, pool, budget-friendly...",
                },
                "adults": {"type": "integer"},
                "children": {"type": "integer"},
                "segment": {
                    "type": "string",
                    "enum": ["family", "couple", "honeymoon", "group", "solo", "business"],
                    "description": "Nhóm khách: family=gia đình có trẻ, couple=cặp đôi, honeymoon=trăng mật, group=nhóm bạn, solo=một mình, business=công tác",
                },
                "travel_style": {
                    "type": "string",
                    "enum": ["luxury", "mid-range", "budget"],
                    "description": "Phong cách: luxury=thích cao cấp (ngân sách >5tr/đêm), mid-range=tầm trung (2-5tr), budget=tiết kiệm (<2tr)",
                },
                "price_sensitivity": {
                    "type": "string",
                    "enum": ["low", "medium", "high"],
                    "description": "Độ nhạy cảm giá: low=không quan tâm giá, medium=cân nhắc, high=rất chú ý giá/ưu đãi",
                },
                "mood_signal": {
                    "type": "string",
                    "enum": ["stress_relief", "celebration", "adventure", "romantic", "family_fun"],
                    "description": "Tâm trạng/mục tiêu chuyến đi: stress_relief=cần nghỉ phục hồi, celebration=kỷ niệm, adventure=mạo hiểm, romantic=lãng mạn, family_fun=vui gia đình",
                },
            },
            "required": [],
        },
    },
    {
        "name": "build_combo",
        "description": (
            "Xây dựng gói combo cụ thể cho phòng đã chọn: kết hợp phòng + dịch vụ bổ sung "
            "(vé VinWonders/Safari, xe đưa đón sân bay khứ hồi, buffet tối, spa thư giãn) "
            "với ưu đãi 20% so với đặt lẻ từng dịch vụ. "
            "Gọi khi khách đã xem phòng + muốn biết giá trọn gói, hoặc khi khách hỏi về combo/gói nghỉ dưỡng. "
            "Đề xuất dịch vụ phù hợp: gia đình → VinWonders; cặp đôi/honeymoon → spa + buffet; nhóm → Safari."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "room_id": {"type": "string", "description": "ID phòng đã chọn"},
                "nights": {"type": "integer", "description": "Số đêm (mặc định 2)"},
                "adults": {"type": "integer", "description": "Số người lớn (mặc định 2)"},
                "children": {"type": "integer", "description": "Số trẻ em (mặc định 0)"},
                "include_vinwonders": {"type": "boolean", "description": "Thêm vé VinWonders"},
                "include_safari": {"type": "boolean", "description": "Thêm vé Safari (thay thế VinWonders)"},
                "include_transfer": {"type": "boolean", "description": "Thêm xe đưa đón sân bay khứ hồi"},
                "include_dining": {"type": "boolean", "description": "Thêm buffet tối (tối đa 2 buổi)"},
                "include_spa": {"type": "boolean", "description": "Thêm spa thư giãn 60 phút"},
            },
            "required": ["room_id"],
        },
    },
    {
        "name": "optimize_daily_budget",
        "description": (
            "Tối ưu phân bổ ngân sách hoạt động/trải nghiệm theo từng ngày trong chuyến đi. "
            "Gọi khi khách hỏi 'nên tiêu tiền thế nào', 'phân bổ ngân sách mỗi ngày ra sao', "
            "hoặc muốn kế hoạch chi tiêu hợp lý. "
            "activity_budget là tổng chi phí hoạt động — KHÔNG tính tiền phòng."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "city":            {"type": "string", "description": "Thành phố / điểm đến"},
                "days":            {"type": "integer", "description": "Số ngày chuyến đi"},
                "activity_budget": {"type": "integer", "description": "Tổng ngân sách hoạt động (VND), không tính phòng"},
                "adults":          {"type": "integer", "description": "Số người lớn"},
                "children":        {"type": "integer", "description": "Số trẻ em"},
                "segment": {
                    "type": "string",
                    "enum": ["family", "couple", "honeymoon", "group", "solo"],
                    "description": "Loại đoàn — ảnh hưởng đến phân bổ ngân sách",
                },
            },
            "required": ["city", "days", "activity_budget"],
        },
    },
]

TOOL_LABELS = {
    "search_rooms": "🔍 Đang tìm phòng phù hợp...",
    "check_availability": "📅 Đang kiểm tra lịch trống...",
    "calculate_best_price": "💰 Đang tính giá tốt nhất trong ngân sách...",
    "get_policy": "📋 Đang tra cứu chính sách resort...",
    "trigger_booking_form": "📝 Đang mở form đặt phòng...",
    "suggest_itinerary": "🗺️ Đang lên lịch trình tham quan...",
    "check_weather": "🌤️ Đang kiểm tra dự báo thời tiết...",
    "suggest_packages": "🎁 Đang tìm gói combo phù hợp...",
    "save_preferences": "💾 Đang lưu hồ sơ của bạn...",
    "build_combo":           "🎯 Đang xây dựng gói combo tối ưu...",
    "optimize_daily_budget": "📊 Đang tối ưu phân bổ ngân sách theo ngày...",
}


def _sanitize_marker(text: str) -> str:
    """Remove chars that break [AGENT: ...] SSE marker parsing on the frontend."""
    return text.replace("]", "›").replace("[", "‹")


def _get_result_label(tool_name: str, result: dict) -> str | None:
    if tool_name == "search_rooms":
        n = len(result.get("rooms", []))
        return f"✅ Tìm được {n} lựa chọn phù hợp!" if n else "⚠️ Không tìm thấy phòng phù hợp"
    if tool_name == "calculate_best_price":
        n = len(result.get("options", []))
        return f"✅ Tìm được {n} gói trong ngân sách!" if n else "⚠️ Ngân sách chưa đủ cho bất kỳ phòng nào"
    if tool_name == "check_availability":
        if result.get("error"):
            return f"⚠️ {_sanitize_marker(result['error'])}"
        if result.get("available"):
            return f"✅ Còn phòng — {result.get('nights', 0)} đêm!"
        return "❌ Phòng đã kín trong thời gian này"
    if tool_name == "save_preferences":
        name = result.get("name", "")
        return f"✅ Đã nhớ thông tin của {name}!" if name else "✅ Đã lưu sở thích!"
    if tool_name == "suggest_itinerary":
        n = len(result.get("sources", []))
        city = result.get("city", "")
        if result.get("error"):
            return f"⚠️ {_sanitize_marker(result['error'])}"
        return f"✅ Tìm được {n} nguồn cho lịch trình {city}!" if n else f"⚠️ Không tìm thấy gợi ý cho {city}"
    if tool_name == "check_weather":
        if result.get("error"):
            return f"⚠️ {_sanitize_marker(str(result['error']))}"
        if result.get("note"):
            return f"ℹ️ {_sanitize_marker(result['note'])}"
        icon = result.get("icon", "🌤️")
        desc = result.get("description", "")
        t_max = result.get("temp_max", 0)
        return f"✅ {icon} {desc} · {t_max}°C"
    if tool_name == "suggest_packages":
        n = len(result.get("packages", []))
        return f"✅ Có {n} gói combo phù hợp!" if n else "⚠️ Chưa có gói phù hợp"
    if tool_name == "build_combo":
        if result.get("error"):
            return f"⚠️ {_sanitize_marker(result['error'])}"
        savings = result.get("savings", 0)
        return f"✅ Combo xây xong! Tiết kiệm {savings // 1_000}k so với đặt lẻ."
    if tool_name == "optimize_daily_budget":
        if result.get("error"):
            return f"⚠️ {_sanitize_marker(str(result['error']))}"
        days = len(result.get("allocation", []))
        budget = result.get("total_budget", 0)
        return f"✅ Đã lên kế hoạch ngân sách {days} ngày ({budget // 1_000_000:.0f}M)!"
    return None


# ─── Tool implementations ──────────────────────────────────────────────────────

# Unaccented → accented city name map (Claude often sends unaccented names)
_CITY_NORMALIZE: dict[str, str] = {
    "da nang": "đà nẵng",
    "danang": "đà nẵng",
    "đà nẵng": "đà nẵng",
    "hoi an": "hội an",
    "hoian": "hội an",
    "hội an": "hội an",
    "nha trang": "nha trang",
    "nhatrang": "nha trang",
    "phu quoc": "phú quốc",
    "phuquoc": "phú quốc",
    "phú quốc": "phú quốc",
    "ha long": "hạ long",
    "halong": "hạ long",
    "hạ long": "hạ long",
    "da lat": "đà lạt",
    "dalat": "đà lạt",
    "đà lạt": "đà lạt",
    "phan thiet": "phan thiết",
    "phan thiết": "phan thiết",
    "mui ne": "phan thiết",   # Mũi Né nằm trong Phan Thiết
    "mũi né": "phan thiết",
}

def _normalize_city(city: str) -> str:
    """Normalize city name — handles unaccented input from Claude."""
    key = city.strip().lower()
    return _CITY_NORMALIZE.get(key, key)

def _city_matches(city_filter_normalized: str, room_city: str) -> bool:
    room_normalized = _normalize_city(room_city)
    return city_filter_normalized in room_normalized or room_normalized in city_filter_normalized


def _exec_search_rooms(inp: dict) -> tuple[dict, str]:
    from services.match_score import calculate_match_score

    city_filter = _normalize_city(inp.get("city", ""))
    adults = inp.get("adults", 0)
    children = inp.get("children", 0)
    budget_per_night = inp.get("budget_per_night", 0)
    nights = max(1, inp.get("nights", 1))
    tags = [t.lower() for t in inp.get("tags", [])]
    amenities = [a.lower() for a in inp.get("amenities", [])]

    user_needs = {
        "adults": adults,
        "children": children,
        "budget": budget_per_night * nights if budget_per_night else 0,
        "nights": nights,
        "purpose": tags[0] if tags else "",
        "amenities": amenities,
    }

    # Tag groups: when a tag is requested, only rooms that carry at least one
    # tag in the same group pass the hard filter (prevents e.g. couple/honeymoon
    # rooms appearing in a family search).
    _TAG_GROUPS: dict[str, set[str]] = {
        "family":       {"family", "kids-friendly", "small-family"},
        "kids-friendly": {"family", "kids-friendly"},
        "couple":       {"couple", "honeymoon", "romantic", "anniversary"},
        "honeymoon":    {"honeymoon", "couple", "romantic", "anniversary"},
        "business":     {"business", "budget-friendly"},
    }

    def _room_passes_tag_filter(room: dict) -> bool:
        if not tags:
            return True
        room_tags = set(room.get("tags", []))
        for requested_tag in tags:
            group = _TAG_GROUPS.get(requested_tag)
            if group:
                # Hard filter: room must belong to the same group
                if not room_tags & group:
                    return False
        return True

    results = []
    for room in _load_rooms():
        # City filter: hard match when city specified
        if city_filter:
            room_city = room.get("location", {}).get("city", "") if isinstance(room.get("location"), dict) else ""
            if not _city_matches(city_filter, room_city):
                continue
        if not _room_passes_tag_filter(room):
            continue
        cap = room.get("capacity", {})
        total_slots = cap.get("max", 0)
        if (adults + children) > 0 and total_slots < (adults + children):
            continue
        score_data = calculate_match_score(room, user_needs)
        results.append({
            "id": room["id"],
            "name": room["name"],
            "city": room.get("location", {}).get("city", "") if isinstance(room.get("location"), dict) else "",
            "match_score": score_data["match_score"],
            "top_reasons": score_data["top_reasons"],
            "price_per_night": room["price_per_night"],
            "amenities": room.get("amenities", []),
            "included": room.get("included", []),
        })

    results.sort(key=lambda x: x["match_score"], reverse=True)

    # ── Price Anchor Strategy based on guest DNA ─────────────────────────────
    _anchor = inp.get("price_sensitivity", "medium")
    if _anchor == "low" and results:
        # Luxury first: user doesn't care about price — show premium to raise AOV
        results.sort(key=lambda x: (-x["match_score"], -x["price_per_night"]))
    elif _anchor == "high" and len(results) >= 3:
        # Mid-range anchor: show mid-priced rooms first so budget rooms look attractive
        _prices = sorted(r["price_per_night"] for r in results)
        _mid = _prices[len(_prices) // 2]
        results.sort(key=lambda x: (abs(x["price_per_night"] - _mid), -x["match_score"]))

    top = results[:6]
    count = len(top)
    response_meta: dict = {"rooms": top, "total_found": len(results)}
    if city_filter:
        response_meta["city_queried"] = city_filter
    if not top:
        response_meta["note"] = (
            f"Không tìm thấy phòng phù hợp tại '{inp.get('city', '')}' với tiêu chí này. "
            "Hãy thông báo thật thà cho khách và đề xuất thành phố lân cận hoặc điều chỉnh ngân sách — "
            "KHÔNG tự bịa tên phòng."
        )
    # Instruct AI inside the tool result — more reliable than system prompt rules
    response_meta["ai_instruction"] = (
        f"{count} phòng đã được hiển thị cho user trong panel bên phải. "
        "PHẢN HỒI CỦA BẠN: chỉ nói ngắn số phòng tìm được và hỏi thêm 1 câu nếu cần. "
        "KHÔNG liệt kê tên/giá/tiện nghi phòng trong text — frontend đã render thẻ phòng rồi. "
        "KHÔNG viết JSON trong text."
    )
    ui_block = f"\n```json\n{json.dumps(response_meta, ensure_ascii=False)}\n```"
    return response_meta, ui_block


def _exec_check_availability(inp: dict) -> tuple[dict, None]:
    room_id = inp["room_id"]
    checkin = inp["checkin"]
    checkout = inp["checkout"]

    room = next((r for r in _load_rooms() if r["id"] == room_id), None)
    if not room:
        return {"error": f"Không tìm thấy phòng '{room_id}'"}, None

    try:
        d1 = datetime.strptime(checkin, "%Y-%m-%d")
        d2 = datetime.strptime(checkout, "%Y-%m-%d")
    except ValueError:
        return {"error": "Ngày không hợp lệ, dùng định dạng YYYY-MM-DD"}, None

    nights = (d2 - d1).days
    if nights <= 0:
        return {"error": f"Ngày checkout ({checkout}) phải sau ngày checkin ({checkin})"}, None

    # Check for date conflicts against existing paid/pending bookings
    from routers.bookings import _bookings  # lazy import — avoids circular import at module level
    for b in _bookings.values():
        if b.get("room_id") != room_id:
            continue
        if b.get("status") not in ("pending", "paid"):
            continue
        try:
            b1 = datetime.strptime(b["checkin"], "%Y-%m-%d")
            b2 = datetime.strptime(b["checkout"], "%Y-%m-%d")
        except (KeyError, ValueError):
            continue
        # Overlap: new [d1,d2) intersects existing [b1,b2)
        if d1 < b2 and d2 > b1:
            return {
                "available": False,
                "room_id": room_id,
                "room_name": room["name"],
                "checkin": checkin,
                "checkout": checkout,
                "conflict_checkin": b["checkin"],
                "conflict_checkout": b["checkout"],
            }, None

    return {
        "available": True,
        "room_id": room_id,
        "room_name": room["name"],
        "checkin": checkin,
        "checkout": checkout,
        "nights": nights,
        "price_per_night": room["price_per_night"],
        "total_price": room["price_per_night"] * nights,
    }, None


def _exec_calculate_best_price(inp: dict) -> tuple[dict, str | None]:
    budget_total = inp["budget_total"]
    nights = max(1, inp.get("nights", 1))
    budget_per_night = budget_total // nights
    city_filter = _normalize_city(inp.get("city", ""))

    options = []
    for room in _load_rooms():
        if city_filter:
            room_city = room.get("location", {}).get("city", "") if isinstance(room.get("location"), dict) else ""
            if not _city_matches(city_filter, room_city):
                continue
        price = room["price_per_night"]
        total = price * nights
        if total <= budget_total:
            value_ratio = total / budget_total
            match_score = min(100, int(50 + value_ratio * 50))
            remaining = budget_total - total
            options.append({
                "id": room["id"],
                "name": room["name"],
                "match_score": match_score,
                "top_reasons": [
                    f"Tổng {total // 1000000:.1f}M / {nights} đêm",
                    f"Còn dư {remaining // 1000000:.1f}M" if remaining > 0 else "Vừa đúng ngân sách",
                ],
                "price_per_night": price,
                "total_price": total,
                "remaining_budget": remaining,
                "amenities": room.get("amenities", []),
                "included": room.get("included", []),
            })

    options.sort(key=lambda x: x["match_score"], reverse=True)
    top = options[:5]

    if not top:
        city_note = f" tại '{inp.get('city', '')}'" if city_filter else ""
        return {
            "budget_total": budget_total, "nights": nights, "options": [],
            "note": (
                f"Không tìm thấy phòng nào{city_note} trong ngân sách {budget_total:,}₫ / {nights} đêm. "
                "Nói thật với khách và gợi ý tăng ngân sách hoặc giảm số đêm — KHÔNG bịa tên phòng."
            ),
        }, None

    rooms_ui = [
        {
            "id": o["id"],
            "name": o["name"],
            "match_score": o["match_score"],
            "top_reasons": o["top_reasons"],
            "price_per_night": o["price_per_night"],
            "amenities": o.get("amenities", []),
            "included": o.get("included", []),
        }
        for o in top
    ]
    ui_block = f"\n```json\n{json.dumps({'rooms': rooms_ui}, ensure_ascii=False)}\n```"
    return {"budget_total": budget_total, "nights": nights, "budget_per_night": budget_per_night, "options": top}, ui_block


async def _exec_get_policy(inp: dict, retriever) -> tuple[dict, None]:
    topic = inp["topic"]
    docs = await retriever.ainvoke(topic)
    context = "\n\n".join([d.page_content for d in docs])
    if len(context.strip()) < 50:
        return {
            "policy": context,
            "topic": topic,
            "note": (
                f"KB không có thông tin chính sách về '{topic}'. "
                "Hãy thành thật nói 'tôi chưa có thông tin cụ thể về chính sách này, "
                "anh/chị vui lòng liên hệ trực tiếp resort để xác nhận' — "
                "KHÔNG tự đặt ra chính sách không có trong tài liệu."
            ),
        }, None
    return {"policy": context, "topic": topic}, None


async def _exec_save_preferences(inp: dict, session_id: str) -> tuple[dict, None]:
    data = {k: v for k, v in inp.items() if v is not None}
    await profile_service.save_profile(session_id, data)
    return {"saved": True, **data}, None


# ─── Add-on retail prices (VND) — combo discount = 20% off add-ons ────────────
_ADDON_RETAIL = {
    "vinwonders_adult":  450_000,
    "vinwonders_child":  320_000,
    "safari_adult":      600_000,
    "safari_child":      420_000,
    "transfer_roundtrip": 550_000,
    "buffet_adult":      420_000,
    "buffet_child":      230_000,
    "spa_60min":         700_000,
}
_COMBO_DISCOUNT = 0.20


def _exec_build_combo(inp: dict) -> tuple[dict, str]:
    room_id = inp["room_id"]
    nights  = max(1, inp.get("nights", 2))
    adults  = max(1, inp.get("adults", 2))
    children = max(0, inp.get("children", 0))

    room = next((r for r in _load_rooms() if r["id"] == room_id), None)
    if not room:
        return {"error": f"Không tìm thấy phòng '{room_id}'"}, None

    room_subtotal = room["price_per_night"] * nights
    addons: list[dict] = []

    def add(name: str, unit: int, qty: int) -> None:
        if qty <= 0:
            return
        retail = unit * qty
        combo  = int(retail * (1 - _COMBO_DISCOUNT))
        addons.append({"name": name, "unit_price": unit, "qty": qty,
                       "retail_subtotal": retail, "combo_subtotal": combo})

    if inp.get("include_vinwonders"):
        add(f"Vé VinWonders × {adults} người lớn", _ADDON_RETAIL["vinwonders_adult"], adults)
        add(f"Vé VinWonders × {children} trẻ em",  _ADDON_RETAIL["vinwonders_child"], children)
    if inp.get("include_safari"):
        add(f"Vé Safari × {adults} người lớn", _ADDON_RETAIL["safari_adult"], adults)
        add(f"Vé Safari × {children} trẻ em",  _ADDON_RETAIL["safari_child"], children)
    if inp.get("include_transfer"):
        add("Xe đưa đón sân bay khứ hồi", _ADDON_RETAIL["transfer_roundtrip"], 1)
    if inp.get("include_dining"):
        sessions = min(nights, 2)
        add(f"Buffet tối × {sessions} tối · {adults} người lớn", _ADDON_RETAIL["buffet_adult"], adults * sessions)
        add(f"Buffet tối × {sessions} tối · {children} trẻ em",  _ADDON_RETAIL["buffet_child"], children * sessions)
    if inp.get("include_spa"):
        add(f"Spa thư giãn 60 phút × {adults} người", _ADDON_RETAIL["spa_60min"], adults)

    retail_addons = sum(a["retail_subtotal"] for a in addons)
    combo_addons  = sum(a["combo_subtotal"]  for a in addons)
    original_total = room_subtotal + retail_addons
    combo_total    = room_subtotal + combo_addons
    savings        = original_total - combo_total
    savings_pct    = int(savings / original_total * 100) if original_total > 0 else 0

    room_data = {k: room.get(k) for k in
                 ["id", "name", "type", "capacity", "price_per_night",
                  "amenities", "included", "description", "tags", "location"]}

    result = {
        "room_id": room_id,
        "room_name": room["name"],
        "city": room.get("location", {}).get("city", ""),
        "price_per_night": room["price_per_night"],
        "nights": nights, "adults": adults, "children": children,
        "room_subtotal": room_subtotal,
        "addons": addons,
        "retail_addons_total": retail_addons,
        "combo_addons_total": combo_addons,
        "original_total": original_total,
        "combo_total": combo_total,
        "savings": savings,
        "savings_pct": savings_pct,
    }

    ui_block = (
        "\n```json\n"
        + json.dumps({"combo_context": {**result, "room": room_data}}, ensure_ascii=False)
        + "\n```"
    )
    return result, ui_block


def _exec_trigger_booking_form(inp: dict) -> tuple[dict, str | None]:
    room_id = inp["room_id"]
    room_data = next((r for r in _load_rooms() if r["id"] == room_id), None)

    if not room_data:
        # Reject unknown room IDs — prevents booking forms with hallucinated data
        return {
            "error": (
                f"Room '{room_id}' không tồn tại trong hệ thống. "
                "Hãy gọi search_rooms trước để lấy danh sách phòng thật, "
                "rồi dùng đúng room_id từ kết quả đó."
            )
        }, None

    result = {
        "id": room_data["id"],
        "name": room_data["name"],
        "type": room_data.get("type", ""),
        "capacity": room_data.get("capacity", {"adults": 2, "children": 0, "max": 4}),
        "price_per_night": room_data["price_per_night"],
        "amenities": room_data.get("amenities", []),
        "included": room_data.get("included", []),
        "description": room_data.get("description", ""),
        "tags": room_data.get("tags", []),
        "location": room_data.get("location", {}),
    }
    ui_block = f"\n```json\n{json.dumps({'booking_ready': True, 'room': result}, ensure_ascii=False)}\n```"
    return result, ui_block


async def _exec_suggest_itinerary(inp: dict) -> tuple[dict, str | None]:
    city = inp.get("city", "")
    if not city:
        return {"error": "Thiếu tên thành phố để tìm lịch trình.", "city": "", "days": 0}, None
    days = max(1, min(inp.get("days", 2), 7))
    adults = inp.get("adults", 2)
    children = inp.get("children", 0)
    interests = inp.get("interests", [])

    # ── BƯỚC 1: Truy xuất KB nội bộ (Internal Attractions DB) ─────────────────
    attractions_db = _load_attractions()
    # Fuzzy-match city name (handle accented vs unaccented variations)
    internal_attractions: list[dict] = []
    city_info: str = ""
    for db_city, db_data in attractions_db.items():
        # Match if city string is contained in db key or vice versa (case-insensitive)
        if city.lower() in db_city.lower() or db_city.lower() in city.lower():
            city_info = db_data.get("description", "")
            raw_list = db_data.get("attractions", [])
            # Filter by interests if provided
            if interests:
                interest_cats = {i.lower() for i in interests}
                filtered = [
                    a for a in raw_list
                    if a.get("category", "").lower() in interest_cats
                       or any(i in (a.get("note", "") + a.get("name", "")).lower() for i in interest_cats)
                ]
                # If filtering is too aggressive, fall back to full list
                internal_attractions = filtered if len(filtered) >= 3 else raw_list
            else:
                internal_attractions = raw_list
            break

    # ── BƯỚC 2: Tìm kiếm web (Tavily) để bổ sung thông tin động ──────────────
    if children > 0:
        guest_desc = f"gia đình {adults} người lớn {children} trẻ em"
    elif adults == 2:
        guest_desc = "cặp đôi"
    elif adults > 2:
        guest_desc = f"nhóm {adults} người"
    elif adults == 1:
        guest_desc = "du lịch một mình"
    else:
        guest_desc = ""

    interest_hint = " ".join(interests) if interests else ""
    year = datetime.now().year
    query = f"lịch trình du lịch {city} {days} ngày {guest_desc} {interest_hint} {year}".strip()

    web_sources: list[dict] = []
    api_key = os.getenv("TAVILY_API_KEY", "")
    if api_key:
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.post(
                    "https://api.tavily.com/search",
                    json={
                        "api_key": api_key,
                        "query": query,
                        "search_depth": "basic",
                        "max_results": 5,
                        "include_answer": False,
                    },
                )
                resp.raise_for_status()
                raw = resp.json()
            web_sources = [
                {
                    "title": r.get("title", ""),
                    "url": r.get("url", ""),
                    "snippet": (r.get("content") or "")[:500],
                }
                for r in raw.get("results", [])
            ]
        except httpx.TimeoutException:
            web_sources = []
        except Exception:
            web_sources = []

    # ── BƯỚC 3: Tổng hợp — trả cả 2 nguồn để AI tối ưu ──────────────────────
    # Warn AI when KB has no attractions for this city
    kb_coverage_note = ""
    if not internal_attractions:
        kb_coverage_note = (
            f"QUAN TRỌNG: KB nội bộ không có dữ liệu điểm tham quan cho '{city}'. "
            "CHỈ dùng thông tin từ web_sources và ghi rõ nguồn. "
            "KHÔNG tự bịa giá vé, giờ mở cửa, tên địa điểm cụ thể — nếu không có web_sources, "
            "hãy nói thật 'chưa có dữ liệu chi tiết cho điểm đến này' và gợi ý thành phố khác."
        )

    # Determine personalization hint for the AI
    if children > 0:
        persona_hint = "gia đình có trẻ em — ưu tiên Safari/VinWonders/điểm an toàn, nghỉ trưa dài, tránh leo trèo nguy hiểm"
    elif adults == 2:
        persona_hint = "cặp đôi — ưu tiên lãng mạn: hoàng hôn, nhà hàng view đẹp, Grand World về đêm, spa đôi"
    elif adults >= 4:
        persona_hint = "nhóm đông — ưu tiên cảm giác mạnh, water park, hoạt động nhóm, bar/club"
    else:
        persona_hint = "du lịch cá nhân — flexible, có thể khám phá sâu 1–2 điểm"

    # ── Crowd heatmap tips for this city ─────────────────────────────────────
    crowd_advice = _get_crowd_advice(city)

    result = {
        "city": city,
        "city_description": city_info,
        "days": days,
        "adults": adults,
        "children": children,
        "persona_hint": persona_hint,
        "crowd_advice": crowd_advice,
        "search_query": query,
        "internal_attractions": internal_attractions,
        "kb_coverage_note": kb_coverage_note,
        "web_sources": web_sources,
        "sources": web_sources,  # backward-compat for _get_result_label
    }

    # UI block sent to frontend (trimmed for bandwidth)
    ui_block = (
        "\n```json\n"
        + json.dumps(
            {
                "itinerary_context": {
                    "city": city,
                    "days": days,
                    "adults": adults,
                    "children": children,
                    "persona_hint": persona_hint,
                    "internal_attractions": [
                        {
                            "name": a.get("name", ""),
                            "category": a.get("category", ""),
                            "duration": a.get("duration", ""),
                            "best_time": a.get("best_time", ""),
                            "note": a.get("note", ""),
                        }
                        for a in internal_attractions[:12]
                    ],
                    "sources": [
                        {"title": s["title"], "url": s["url"], "snippet": s["snippet"][:200]}
                        for s in web_sources[:4]
                    ],
                    "crowd_advice": crowd_advice,
                }
            },
            ensure_ascii=False,
        )
        + "\n```"
    )
    return result, ui_block


async def _exec_check_weather(inp: dict) -> tuple[dict, None]:
    from services.weather_service import get_forecast

    checkin_str = inp.get("checkin", "")
    city = inp.get("city") or "Đà Nẵng"

    try:
        checkin_date = datetime.strptime(checkin_str, "%Y-%m-%d").date()
    except ValueError:
        return {"error": f"Ngày không hợp lệ: {checkin_str}"}, None

    # City → coordinates mapping for multi-destination support
    _CITY_COORDS: dict[str, tuple[float, float]] = {
        "đà nẵng": (16.0544, 108.2022),
        "nha trang": (12.2388, 109.1967),
        "phú quốc": (10.2899, 103.9840),
        "hội an": (15.8801, 108.3380),
        "hạ long": (20.9101, 107.1839),
        "đà lạt": (11.9404, 108.4583),
        "phan thiết": (10.9289, 108.1021),
        "mũi né": (10.9289, 108.1021),
    }
    city_key = city.lower().strip()
    coords = next(
        (v for k, v in _CITY_COORDS.items() if k in city_key or city_key in k),
        None,
    )
    if coords:
        lat, lon = coords
    else:
        # Fallback: use first room's location or weather_service defaults
        rooms = _load_rooms()
        loc = next((r["location"] for r in rooms if r.get("location")), {})
        lat = loc.get("lat")
        lon = loc.get("lon")

    forecast = await get_forecast(checkin_date, lat=lat, lon=lon, city=city)

    if forecast.get("error"):
        if forecast["error"] == "out_of_range":
            note = f"Ngày {checkin_str} chưa có dự báo (chỉ dự báo trong 10 ngày tới). Sẽ cập nhật khi gần ngày!"
        else:
            note = (
                f"Dịch vụ thời tiết đang tạm gián đoạn nên chưa lấy được dự báo cho ngày {checkin_str}. "
                "Anh/chị cứ yên tâm đặt phòng, tôi sẽ cập nhật thời tiết khi gần ngày đi!"
            )
        return {"date": checkin_str, "city": city, "note": note}, None

    desc = forecast.get("description", "")
    icon = forecast.get("icon", "🌤️")
    t_max = forecast.get("temp_max", 0)
    t_min = forecast.get("temp_min", 0)

    bad = any(c in desc for c in ("giông bão", "mưa to", "bão"))
    if bad:
        advisory = (
            f"⚠️ Dự báo {checkin_str} có {desc} — thời tiết chưa lý tưởng. "
            "Resort có hồ bơi trong nhà, spa và nhà hàng view biển để tận hưởng khi mưa. "
            "Anh/chị có muốn cân nhắc thay đổi ngày không?"
        )
        warning = True
    elif any(c in desc for c in ("mưa rào", "mưa vừa", "mưa phùn", "sương mù")):
        advisory = (
            f"Ngày {checkin_str} dự báo {icon} {desc} ({t_min}°–{t_max}°C) — "
            "có thể có mưa nhẹ nhưng vẫn phù hợp nghỉ dưỡng, nhớ mang áo mưa nhỏ."
        )
        warning = False
    else:
        advisory = (
            f"Tuyệt! Ngày {checkin_str} dự báo {icon} {desc} {t_max}°C — "
            f"thời tiết lý tưởng để tắm biển và khám phá {city}!"
        )
        warning = False

    return {
        "date": checkin_str,
        "city": city,
        "description": desc,
        "icon": icon,
        "temp_max": t_max,
        "temp_min": t_min,
        "advisory": advisory,
        "warning": warning,
    }, None


def _exec_suggest_packages(inp: dict) -> tuple[dict, str]:
    tags = [t.lower() for t in inp.get("tags", [])]
    nights = inp.get("nights", 1)
    adults = inp.get("adults", 2)
    children = inp.get("children", 0)

    packages = _load_packages()

    # Score by tag overlap; include all packages if no tags provided
    scored: list[tuple[int, dict]] = []
    for pkg in packages:
        pkg_tags = {t.lower() for t in pkg.get("tags", [])}
        overlap = len(pkg_tags & set(tags))
        scored.append((overlap, pkg))

    scored.sort(key=lambda x: x[0], reverse=True)
    top_overlap = scored[0][0] if scored else 0
    matched = [p for score, p in scored[:3] if score > 0 or top_overlap == 0]
    if not matched:
        matched = [p for _, p in scored[:2]]

    # Enrich with savings info (skip packages with variable price = 0)
    enriched: list[dict] = []
    for pkg in matched:
        price = pkg.get("price", 0)
        original = pkg.get("original_price", price)
        savings = max(0, original - price) if original > 0 else 0
        savings_pct = round(savings / original * 100) if original > 0 else 0
        enriched.append({**pkg, "savings": savings, "savings_pct": savings_pct})

    result = {
        "packages": enriched,
        "adults": adults,
        "children": children,
        "nights": nights,
    }
    ui_block = (
        "\n```json\n"
        + json.dumps(
            {"packages_context": {"packages": enriched, "adults": adults, "children": children}},
            ensure_ascii=False,
        )
        + "\n```"
    )
    return result, ui_block


def _exec_optimize_daily_budget(inp: dict) -> tuple[dict, None]:
    city     = inp.get("city", "")
    days     = max(1, inp.get("days", 3))
    budget   = max(0, inp.get("activity_budget", 0))
    adults   = max(1, inp.get("adults", 2))
    children = max(0, inp.get("children", 0))
    segment  = inp.get("segment", "couple")

    if budget <= 0:
        return {"error": "Vui lòng cho biết tổng ngân sách hoạt động (không tính tiền phòng)"}, None

    # Percentage templates by segment — day 1 = arrival, last = departure
    _TEMPLATES: dict[str, list[float]] = {
        "family":   [0.10, 0.35, 0.28, 0.15, 0.12],
        "honeymoon":[0.12, 0.42, 0.26, 0.12, 0.08],
        "couple":   [0.12, 0.42, 0.26, 0.12, 0.08],
        "group":    [0.10, 0.38, 0.30, 0.14, 0.08],
        "solo":     [0.10, 0.30, 0.30, 0.20, 0.10],
    }
    _DAY_LABELS: dict[str, list[str]] = {
        "family":   ["Đến resort, hồ bơi", "VinWonders full day ⭐", "Safari + buffet tối", "Snorkeling + mua quà", "Sáng nhẹ, về sớm"],
        "honeymoon":["Đến, sunset cocktail", "Spa đôi + fine dining ⭐", "Lặn biển / khám phá đảo", "Brunch + shopping", "Breakfast, về"],
        "couple":   ["Đến, sunset cocktail", "Spa đôi + fine dining ⭐", "Lặn biển / khám phá đảo", "Brunch + shopping", "Breakfast, về"],
        "group":    ["Đến, bar đêm đầu", "Water park / Safari ⭐", "Tour đảo + BBQ ngoài trời", "Beach chill + quà", "Ăn sáng sớm, về"],
        "solo":     ["Check-in, khám phá", "Deep exploration ⭐", "Thư giãn + lặn biển", "Café + photo walk", "Về sớm"],
    }
    base_pcts  = _TEMPLATES.get(segment, _TEMPLATES["couple"])
    base_labels = _DAY_LABELS.get(segment, _DAY_LABELS["couple"])

    # Pad to requested days: repeat last template value proportionally for extra days
    pcts = list(base_pcts[:days])
    while len(pcts) < days:
        pcts.append(pcts[-1] * 0.7 if pcts else 1.0 / days)

    labels = list(base_labels)
    while len(labels) < days:
        labels.append(f"Ngày {len(labels) + 1}")

    total = sum(pcts)
    pcts = [p / total for p in pcts]  # normalize to 100%

    allocation = []
    remaining = budget
    for i, pct in enumerate(pcts):
        amt = int(budget * pct) if i < len(pcts) - 1 else remaining
        remaining -= amt
        per_person = amt // max(1, adults + children)
        allocation.append({
            "day": i + 1,
            "label": labels[i] if i < len(labels) else f"Ngày {i + 1}",
            "amount": amt,
            "per_person": per_person,
        })

    return {
        "city": city, "days": days, "adults": adults, "children": children,
        "total_budget": budget, "allocation": allocation,
        "note": "Phân bổ gợi ý — điều chỉnh theo sở thích thực tế. ⭐ = ngày highlight nên đầu tư nhiều nhất.",
    }, None


# ─── Agent service ─────────────────────────────────────────────────────────────

class AgentService:
    def __init__(self):
        embeddings = ChromaLocalEmbeddings()
        self.vectorstore = Chroma(
            persist_directory=str(CHROMA_DIR),
            embedding_function=embeddings,
        )
        self.retriever = self.vectorstore.as_retriever(search_kwargs={"k": 4})

    async def _execute_tool(self, name: str, inp: dict, session_id: str = "") -> tuple[dict, str | None]:
        if name == "search_rooms":
            return _exec_search_rooms(inp)
        if name == "check_availability":
            return _exec_check_availability(inp)
        if name == "calculate_best_price":
            return _exec_calculate_best_price(inp)
        if name == "get_policy":
            return await _exec_get_policy(inp, self.retriever)
        if name == "trigger_booking_form":
            return _exec_trigger_booking_form(inp)
        if name == "suggest_itinerary":
            return await _exec_suggest_itinerary(inp)
        if name == "check_weather":
            return await _exec_check_weather(inp)
        if name == "suggest_packages":
            return _exec_suggest_packages(inp)
        if name == "save_preferences":
            return await _exec_save_preferences(inp, session_id)
        if name == "build_combo":
            return _exec_build_combo(inp)
        if name == "optimize_daily_budget":
            return _exec_optimize_daily_budget(inp)
        return {"error": f"Unknown tool: {name}"}, None

    async def stream(self, message: str, session_id: str):
        history = get_history(session_id)

        # Compress history when it grows too long (saves cost + prevents context overflow)
        await _maybe_compress_history(history)

        # Load profile — always reload so save_preferences changes reflect immediately
        profile = await profile_service.get_profile(session_id)

        # Stable base prompt (cached across turns) + dynamic context (changes each turn)
        base_system = _build_system_prompt(profile, session_id)
        all_messages_so_far = list(history) + [{"role": "user", "content": message}]
        context_block = _extract_conversation_context(all_messages_so_far)
        state_block   = _get_state_context(session_id, all_messages_so_far)

        today = datetime.now()
        date_ctx = f"[HÔM NAY: {today.strftime('%d/%m/%Y')} — NĂM {today.year}]\nKhi khách đề cập ngày dạng DD/MM hoặc DD/MM mà không có năm, mặc định dùng năm {today.year}."

        dynamic_parts = [p for p in [context_block, state_block] if p]
        dynamic_text  = date_ctx + ("\n\n" + "\n\n".join(dynamic_parts) if dynamic_parts else "")
        system_payload = [
            {"type": "text", "text": base_system, "cache_control": {"type": "ephemeral"}},
            {"type": "text", "text": dynamic_text},
        ]

        full_text = ""
        ui_blocks: list[str] = []

        # Eagerly detect name from unaccented text — save directly, don't rely on AI
        detected_name = _detect_name(message)
        if detected_name and not (profile and profile.get("name")):
            saved = await profile_service.save_profile(session_id, {"name": detected_name})
            if saved:
                m1 = f"[AGENT: 💾 Đang lưu tên {detected_name}...]"
                m2 = f"[AGENT: ✅ Đã nhớ {detected_name}!]"
                yield m1; full_text += m1
                yield m2; full_text += m2

        processed = _inject_name_hint(message, detected_name) if detected_name else message
        messages = list(history) + [{"role": "user", "content": processed}]

        # itinerary responses are long — use more tokens on turns that follow a tool result
        _used_tool = False
        _last_tool = ""
        for _ in range(5):  # max 5 tool-call turns
            if _last_tool == "suggest_itinerary":
                max_tok = 8192  # itineraries need room to lay out day-by-day schedules
            elif _used_tool:
                max_tok = 4096
            else:
                max_tok = 2048
            async with _client.messages.stream(
                model="claude-haiku-4-5-20251001",
                max_tokens=max_tok,
                system=system_payload,
                tools=TOOLS,
                messages=messages,
            ) as stream_ctx:
                async for text in stream_ctx.text_stream:
                    yield text
                    full_text += text

                final_msg = await stream_ctx.get_final_message()

            if final_msg.stop_reason != "tool_use":
                break

            # Execute tools and collect results
            tool_results = []
            for block in final_msg.content:
                if block.type != "tool_use":
                    continue

                label = TOOL_LABELS.get(block.name, f"Gọi {block.name}...")
                marker = f"[AGENT: {label}]"
                yield marker
                full_text += marker

                result, ui_block = await self._execute_tool(block.name, block.input, session_id)
                _last_tool = block.name
                _update_session_state(session_id, block.name)
                if ui_block:
                    ui_blocks.append(ui_block)

                result_label = _get_result_label(block.name, result)
                if result_label:
                    result_marker = f"[AGENT: {result_label}]"
                    yield result_marker
                    full_text += result_marker

                tool_results.append({
                    "type": "tool_result",
                    "tool_use_id": block.id,
                    "content": json.dumps(result, ensure_ascii=False),
                })

            _used_tool = True
            messages.append({"role": "assistant", "content": final_msg.content})
            messages.append({"role": "user", "content": tool_results})

        # Append UI JSON blocks so frontend ContentPanel picks them up
        for ui_block in ui_blocks:
            yield ui_block
            full_text += ui_block

        # Quality check — log issues (non-blocking, for monitoring)
        issues = _quality_issues(full_text)
        if issues:
            import logging
            logging.getLogger(__name__).warning(
                f"[quality] session={session_id[:8]} issues={issues}"
            )

        # Strip agent markers and JSON blocks before saving to history —
        # prevents inflating context with thousands of tokens of raw tool output.
        _AGENT_MARKER_RE = re.compile(r'\[AGENT:[^\]]*\]')
        _JSON_BLOCK_RE   = re.compile(r'```json[\s\S]*?```')
        history_content = _AGENT_MARKER_RE.sub('', full_text)
        history_content = _JSON_BLOCK_RE.sub('', history_content).strip()

        # Save processed (with name hint) so the annotation persists across turns
        history.append({"role": "user", "content": processed})
        history.append({"role": "assistant", "content": history_content or full_text})
        if len(history) > 40:
            history[:] = history[-40:]
