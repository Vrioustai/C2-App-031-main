# Project Brief — TripNest AI

## Vấn đề

Khách tìm gói nghỉ dưỡng đối mặt với website phức tạp, hàng chục loại phòng/combo,
chính sách rải rác — dẫn đến bỏ giỏ cao. Nhân viên tư vấn không có 24/7.

## Giải pháp

AI trợ lý chat 24/7 hỏi nhu cầu khách → chấm Match Score → tư vấn cá nhân hóa
→ trả lời chính sách → dẫn hoàn tất đặt phòng qua VietQR.

## Người dùng chính

**"Minh Anh"** — 32 tuổi, Hà Nội, gia đình 4 người, Đà Nẵng 3N2Đ, ngân sách ~12M VND.
Không muốn tốn thời gian so sánh phòng, cần quyết định nhanh trên mọi thiết bị (mobile, tablet, desktop).

## Differentiators

1. **Match Score** — chấm điểm % phù hợp theo 5 tiêu chí, giải thích lý do
2. **VietQR native** — không redirect, không xử lý thẻ
3. **Tư vấn tiếng Việt tự nhiên** — không phải FAQ bot
4. **B2C focused** — cho khách du lịch VN, không phải SaaS cho hotel

## Launch Goal

MVP online, chứng minh AI tăng conversion visitor → booking.
Target: conversion rate ≥ 15% (industry baseline: 2–5%).

## Constraints

- Team 3 người, 4 tuần
- API budget < $30/tháng (Claude Haiku + Prompt Caching)
- Không xử lý dữ liệu thẻ tín dụng
- MVP dùng mock data cho resort

## Trạng thái (2026-06-11)

MVP **hoàn thành** và đã mở rộng sang **Gen2**: AI Travel Agent 11 tools,
floating chat widget, itinerary + combo builder, price alerts, loyalty,
KB 96 phòng / 10 thành phố. Đang chuẩn bị deploy production (Vercel + Fly.io).
Chi tiết: `docs/Architecture-Current.md`
