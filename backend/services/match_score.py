def calculate_match_score(room: dict, user_needs: dict) -> dict:
    score = 0
    reasons = []

    nights = user_needs.get("nights", 1)
    budget = user_needs.get("budget", 0)
    adults = user_needs.get("adults", 2)
    children = user_needs.get("children", 0)
    purpose = user_needs.get("purpose", "")
    requested_amenities = user_needs.get("amenities", [])

    # Budget fit (30%)
    if budget > 0:
        total_price = room.get("price_per_night", 0) * nights
        if total_price <= budget * 0.8:
            score += 30
            reasons.append("Trong ngân sách")
        elif total_price <= budget:
            score += 22
            reasons.append("Vừa ngân sách")
        elif total_price <= budget * 1.15:
            score += 10
            reasons.append("Hơi vượt ngân sách nhẹ")
    else:
        score += 15  # không biết ngân sách → điểm trung bình

    # Date availability (25%) — MVP: mock luôn available
    score += 25
    reasons.append("Còn phòng")

    # Group size fit (20%)
    capacity = room.get("capacity", {})
    cap_adults = capacity.get("adults", 0)
    cap_children = capacity.get("children", 0)
    cap_max = capacity.get("max", 0)

    if cap_adults >= adults and cap_children >= children:
        score += 20
        reasons.append("Phù hợp số người")
    elif cap_max >= adults + children:
        score += 12
        reasons.append("Đủ chỗ (dùng chung)")

    # Purpose fit (15%)
    tags = room.get("tags", [])
    if purpose and purpose in tags:
        score += 15
        reasons.append(f"Lý tưởng cho {purpose}")

    # Amenity match (10%)
    room_amenities = room.get("amenities", [])
    if requested_amenities:
        matched = [a for a in requested_amenities if a in room_amenities]
        score += int(10 * len(matched) / len(requested_amenities))

    return {
        "room_id": room["id"],
        "match_score": min(score, 100),
        "top_reasons": reasons[:2],
    }


def rank_rooms(rooms: list[dict], user_needs: dict) -> list[dict]:
    scored = [calculate_match_score(r, user_needs) for r in rooms]
    return sorted(scored, key=lambda x: x["match_score"], reverse=True)
