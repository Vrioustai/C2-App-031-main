# Knowledge Base Guide — TripNest AI

> Cập nhật: 2026-06-11 | Vị trí: `backend/knowledge_base/`

## Cấu trúc

```
knowledge_base/
├── rooms/rooms.json              # 96 phòng — 10 thành phố
├── attractions/attractions.json  # 12 thành phố — điểm tham quan + giá vé + ẩm thực
├── packages/packages.json        # Gói combo (honeymoon, family, weekend)
├── promotions/promotions.json    # Ưu đãi theo mùa
├── policies/policies.md          # Chính sách Q&A (hủy, trẻ em, thú cưng...)
├── news/news.json                # Bài cẩm nang du lịch
└── meetings/
    ├── venues.json               # Venue hội họp/sự kiện
    └── event_packages.json       # Gói sự kiện
```

---

## rooms.json — 96 phòng

### Schema

```json
{
  "id": "nha-trang-bay-deluxe-ocean-double",
  "name": "Vinpearl Resort & Spa Nha Trang Bay — Deluxe Hướng Biển Giường Đôi",
  "type": "deluxe | standard | suite | villa | family",
  "location": { "city": "Nha Trang", "lat": 12.2388, "lon": 109.1967 },
  "capacity": { "adults": 2, "children": 0, "max": 2 },
  "price_per_night": 2800000,
  "amenities": ["ocean view", "king bed", "45m²", "..."],
  "included": ["breakfast x2", "welcome drink"],
  "description": "Mô tả tiếng Việt — dùng cho RAG retrieval",
  "tags": ["couple", "honeymoon", "ocean-view", "beach"],
  "images": []
}
```

### Quy ước

- **`id`**: kebab-case, pattern `{city}-{hotel-slug}-{room-slug}`
- **`price_per_night`**: VND integer — **không bao giờ dùng float**
- **`description`**: tiếng Việt, nhắc tên khách sạn + đặc điểm nổi bật (giúp vector retrieval)
- **`tags`**: dùng cho Match Score purpose-fit — giá trị phổ biến: `couple`, `family`, `honeymoon`, `romantic`, `luxury`, `budget-friendly`, `kids-friendly`, `group`, `business`, `golf`, `island`, `beach`, `ocean-view`, `pool-view`, `nature`, `private`, `scenic`

### Phân bố hiện tại (96 phòng)

| Thành phố | Số phòng | Khách sạn chính |
|-----------|---------|-----------------|
| Nha Trang | 39 | VP Bay, VP Resort, VP Luxury, VP Empire (Meliá), Hòn Tằm Resort |
| Phú Quốc | 18 | VP Resort & Spa, VP Wonderworld, VinHolidays Fiesta |
| Hạ Long | 9 | VP Resort & Spa Hạ Long |
| Hội An | 9 | VP Resort & Golf Nam Hội An |
| Đà Nẵng | 6 | — |
| Hà Tĩnh | 5 | VP Cửa Sót |
| Nghệ An | 3 | VP Cửa Hội |
| Đà Lạt | 3 | — |
| Phan Thiết | 2 | — |
| Bắc Ninh | 2 | — |

> Nguồn dữ liệu: cross-reference từ `vinpearl_room_types_clean.jsonl` (scrape vinpearl.com) + giá tham khảo thị trường. Giá là **mock data** cho MVP.

---

## attractions.json — 12 thành phố

> 12 thành phố: Đà Nẵng, Nha Trang, Phú Quốc, Hội An, Hạ Long, Đà Lạt, Phan Thiết, Nam Hội An, Hải Phòng, Nghệ An, Hà Tĩnh, Bắc Ninh. (Nhiều hơn 10 thành phố của `rooms.json` — thêm Nam Hội An & Hải Phòng phục vụ itinerary.)

### Schema

```json
{
  "Phú Quốc": {
    "description": "Mô tả tổng quan điểm đến",
    "attractions": [
      {
        "name": "VinWonders Phú Quốc",
        "category": "theme-park",
        "price_from": 950000,
        "duration": "1 ngày",
        "best_time": "9:00-19:00",
        "note": "Công viên chủ đề lớn nhất VN"
      }
    ],
    "food_must_try": ["Gỏi cá trích", "Bún quậy", "..."]
  }
}
```

- `price_from`: VND integer, optional (bỏ qua nếu miễn phí — ghi rõ trong `note`)
- Dùng bởi tools `suggest_itinerary` và `optimize_daily_budget`

### Giá vé Vinpearl đã verify (06/2026)

| Venue | Giá từ |
|-------|--------|
| VinWonders Phú Quốc / Nha Trang | 950.000đ |
| VinWonders Nam Hội An | 650.000đ |
| VinWonders Cửa Hội (Nghệ An) | 80.000–400.000đ |
| Vinpearl Safari Phú Quốc | 750.000đ |
| Vinpearl Golf (PQ/NT/Hội An/Hải Phòng) | 1,6M–3,6M |
| Aquafield Nha Trang (spa) | 300.000đ |
| Grand World PQ / Vinpearl Harbour NT | Miễn phí vào cổng |

---

## Quy trình cập nhật KB

1. Sửa file JSON tương ứng (giữ đúng schema, VND integer)
2. **Restart backend** — ChromaDB re-index khi khởi động
3. Chạy RAG eval: `pytest tests/test_rag_retrieval.py`
4. Test thủ công vài câu hỏi qua chat UI
5. Commit với message mô tả rõ thay đổi (English, imperative)

### Quy tắc RAG (từ CLAUDE.md)

- Chunk size: **300 tokens**, overlap: **50 tokens**
- Policies viết dạng **Q&A** để retrieval tốt hơn
- 20 câu hỏi eval chuẩn: xem `agent_docs/testing.md`
