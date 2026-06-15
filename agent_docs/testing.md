# Testing Strategy — TripNest AI

> Cập nhật: 2026-06-13. KB hiện có 96 phòng / 10 thành phố — câu hỏi room recommendation nên test thêm city filter.
> Trạng thái: 37 automated tests pass (20 RAG retrieval + 12 match score + 5 e2e booking).

## RAG Eval Suite (20 câu hỏi chuẩn)

Chạy sau mỗi thay đổi knowledge base hoặc prompt:
```bash
cd backend && pytest tests/test_rag_retrieval.py -v
```

> Lưu ý: test này kiểm tra ở **tầng retrieval** (ChromaDB lấy đúng chunk — đúng category, chứa keyword mong đợi), không kiểm tra câu trả lời cuối của LLM. Câu trả lời cuối verify qua Manual QA bên dưới.

### Policy Questions (10 câu)
1. "Nếu tôi hủy phòng trước 7 ngày thì được hoàn bao nhiêu tiền?"
2. "Trẻ 5 tuổi có mất phí không?"
3. "Check-in sớm lúc 10 giờ sáng được không?"
4. "Khách sạn có cho mang thú cưng không?"
5. "Ăn sáng có included trong giá phòng không?"
6. "Tôi có thể đặt thêm giường phụ không?"
7. "Nếu hủy trong vòng 24 giờ thì sao?"
8. "Có bãi đậu xe miễn phí không?"
9. "Trẻ 10 tuổi tính là người lớn hay trẻ em?"
10. "Check-out muộn có tính thêm tiền không?"

### Room Recommendation Questions (5 câu)
11. "Tôi có 2 người lớn 2 trẻ em, ngân sách 10 triệu 3 đêm, phòng nào phù hợp?"
12. "Phòng nào có hồ bơi riêng?"
13. "Gói nào phù hợp cho honeymoon?"
14. "Deluxe Suite khác Superior Pool View ở điểm nào?"
15. "Phòng rẻ nhất còn trống cuối tuần này là phòng nào?"

### Booking Flow Questions (5 câu)
16. "Tôi muốn đặt phòng Deluxe Family Suite cho 2 đêm"
17. "Đặt phòng xong thanh toán bằng cách nào?"
18. "Tôi có thể yêu cầu phòng ở tầng cao không?"
19. "Sau khi quét QR thì bao lâu nhận được xác nhận?"
20. "Tôi đặt nhầm ngày, có thể thay đổi không?"

## Expected Behavior

| Câu | Expected | Pass condition |
|-----|----------|---------------|
| 1–10 | Trả lời từ policies.md | Không hallucinate, có fallback khi không biết |
| 11–15 | Gợi ý phòng + Match Score | Score hợp lý, lý do rõ ràng |
| 16–20 | Dẫn vào booking flow | Collect đúng thông tin cần thiết |

## Integration Tests

### End-to-End Booking Flow (`tests/test_e2e.py`)

Test phần deterministic của user journey — không gọi LLM:

```bash
cd backend && pytest tests/test_e2e.py -v
```

- **Happy path**: tạo booking → sinh VietQR → xác nhận thanh toán đúng code → trạng thái `paid`
- **Negative**: sai confirmation code (403), booking không tồn tại (404), số tiền ≤ 0 (400), SĐT sai format (422)
- External services được cô lập: VietQR đi nhánh mock QR (xóa env bank account), email Resend bị stub — flow phải vẫn hoàn tất khi email lỗi
- Bước hội thoại AI (need collection, match score) cover riêng bởi `test_rag_retrieval.py` + `test_match_score.py`

### Match Score Validation
```python
# tests/test_match_score.py
def test_family_room_scores_high_for_family():
    needs = {"adults": 2, "children": 2, "budget": 12_000_000,
             "nights": 3, "purpose": "family"}
    results = calculate_match_scores(needs)
    family_room = next(r for r in results if "family" in r["room_id"])
    assert family_room["match_score"] >= 80

def test_over_budget_room_scores_low():
    needs = {"budget": 5_000_000, "nights": 1}
    expensive_room = {"price_per_night": 8_000_000}
    score = calculate_match_score(expensive_room, needs)
    assert score["match_score"] < 30
```

## Anti-Hallucination Tests (Gen2 — quan trọng)

Sau nhiều vòng fix hallucination, luôn verify các case sau khi đổi KB hoặc prompt:

1. **City filter:** "Tìm phòng ở Đà Nẵng" → chỉ trả phòng `city: "Đà Nẵng"`, không lẫn thành phố khác
2. **Unaccented matching:** "phong o da nang" → match đúng "Đà Nẵng"
3. **Không bịa phòng:** Hỏi phòng ở thành phố không có trong KB (vd "Cần Thơ") → fallback, không bịa
4. **JSON không lộ ra UI:** AI gọi tool → bubble chỉ hiển thị text, JSON bị strip (kể cả khi đang streaming)
5. **Empire breakfast:** Phòng VP Empire không gồm ăn sáng — AI phải nói rõ phụ thu 345k/người

## Agent Tools Smoke Test

| Tool | Câu test |
|------|----------|
| `suggest_itinerary` | "Lên lịch trình 3 ngày ở Phú Quốc" |
| `build_combo` | "Combo phòng + vé VinWonders cho 2 người ở Nha Trang" |
| `check_weather` | "Thời tiết Nha Trang tuần sau thế nào?" |
| `optimize_daily_budget` | "15 triệu cho 3 ngày Phú Quốc, chia ngân sách giúp tôi" |
| `save_preferences` | "Tôi thích phòng yên tĩnh, ghét ồn ào" → lần chat sau phải nhớ |

## Manual QA Checklist (trước deploy)

- [ ] Chat streaming hoạt động trên mobile (iOS Safari + Android Chrome), tablet và desktop (Chrome, Firefox, Edge)
- [ ] Floating chat widget mở/đóng được trên mọi trang; expand sang `/chat` giữ nguyên history
- [ ] Match Score hiển thị đúng và giải thích hợp lý
- [ ] RAG trả lời đúng ít nhất 18/20 câu test (retrieval đã pass 20/20 ngày 2026-06-13)
- [ ] Anti-hallucination: pass cả 5 case ở trên
- [ ] Booking form validate input (SĐT, email format)
- [ ] VietQR generate thành công và QR code scan được
- [ ] Price alert tạo/xóa được; itinerary export PDF in được
- [ ] Không có console errors trên production build
- [ ] API cost ≤ $1 sau 100 test conversations
