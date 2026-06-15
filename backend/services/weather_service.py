import os
import logging
from datetime import date, datetime, timedelta, timezone

import httpx

logger = logging.getLogger(__name__)

_DEFAULT_CITY = os.getenv("RESORT_CITY", "Đà Nẵng")
_DEFAULT_LAT  = float(os.getenv("RESORT_LAT", "16.0544"))
_DEFAULT_LON  = float(os.getenv("RESORT_LON", "108.2022"))

_VN_TZ = timezone(timedelta(hours=7))

# WMO weather interpretation codes → (description, emoji)
_WMO: list[tuple[int, str, str]] = [
    (95, "giông bão", "⛈️"),
    (80, "mưa rào", "🌦️"),
    (65, "mưa to", "🌧️"),
    (63, "mưa vừa", "🌧️"),
    (51, "mưa phùn", "🌦️"),
    (45, "sương mù", "🌫️"),
    (3,  "trời nhiều mây", "☁️"),
    (2,  "trời có mây", "⛅"),
    (1,  "hầu như nắng", "🌤️"),
    (0,  "nắng đẹp", "☀️"),
]

# MET Norway symbol_code keywords → (description, emoji, severity 0=xấu nhất).
# Thứ tự danh sách là thứ tự MATCH (cụ thể trước chung: "partlycloudy" phải đứng
# trước "cloudy" vì là superstring); cột severity quyết định nhãn nào thắng
# khi một ngày có nhiều loại thời tiết.
_MET_NO_SYMBOL: list[tuple[str, str, str, int]] = [
    ("thunder",       "giông bão", "⛈️", 0),
    ("heavyrain",     "mưa to", "🌧️", 1),
    ("rain",          "mưa rào", "🌦️", 2),
    ("sleet",         "mưa lạnh", "🌧️", 2),
    ("snow",          "tuyết", "🌨️", 2),
    ("fog",           "sương mù", "🌫️", 3),
    ("partlycloudy",  "trời có mây", "⛅", 5),
    ("cloudy",        "trời nhiều mây", "☁️", 4),
    ("fair",          "hầu như nắng", "🌤️", 6),
    ("clearsky",      "nắng đẹp", "☀️", 7),
]


def _wmo_label(code: int) -> tuple[str, str]:
    for threshold, desc, icon in _WMO:
        if code >= threshold:
            return desc, icon
    return "trời đẹp", "🌤️"


def _met_no_label(symbol_codes: list[str]) -> tuple[str, str]:
    """Pick the most severe condition among the day's symbol codes.

    Match từng code riêng (first-match theo thứ tự cụ thể→chung), rồi chọn
    nhãn có severity thấp nhất trong ngày.
    """
    best: tuple[int, str, str] | None = None
    for code in symbol_codes:
        for keyword, desc, icon, severity in _MET_NO_SYMBOL:
            if keyword in code:
                if best is None or severity < best[0]:
                    best = (severity, desc, icon)
                break
    return (best[1], best[2]) if best else ("trời đẹp", "🌤️")


# Mỗi fetcher trả về dict {"YYYY-MM-DD": (desc, icon, t_max, t_min)} hoặc None khi lỗi


async def _fetch_open_meteo(lat: float, lon: float) -> dict[str, tuple[str, str, int, int]] | None:
    url = (
        "https://api.open-meteo.com/v1/forecast"
        f"?latitude={lat}&longitude={lon}"
        "&daily=temperature_2m_max,temperature_2m_min,weathercode"
        "&forecast_days=10&timezone=Asia%2FHo_Chi_Minh"
    )
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            r = await client.get(url)
            r.raise_for_status()
            data = r.json()
        daily = data["daily"]
        out: dict[str, tuple[str, str, int, int]] = {}
        for i, d in enumerate(daily["time"]):
            desc, icon = _wmo_label(int(daily["weathercode"][i]))
            out[d] = (desc, icon,
                      round(daily["temperature_2m_max"][i]),
                      round(daily["temperature_2m_min"][i]))
        return out
    except Exception as e:
        logger.warning(f"[weather] open-meteo failed: {e}")
        return None


async def _fetch_met_no(lat: float, lon: float) -> dict[str, tuple[str, str, int, int]] | None:
    """Fallback: MET Norway locationforecast (miễn phí, yêu cầu User-Agent định danh)."""
    url = f"https://api.met.no/weatherapi/locationforecast/2.0/compact?lat={lat}&lon={lon}"
    headers = {"User-Agent": "TripNestAI/1.0 https://tripnesttravel.online"}
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            r = await client.get(url, headers=headers)
            r.raise_for_status()
            data = r.json()

        # Gom timeseries (UTC) theo ngày địa phương VN: max/min nhiệt độ + symbol codes
        days: dict[str, dict] = {}
        for point in data["properties"]["timeseries"]:
            ts = datetime.fromisoformat(point["time"].replace("Z", "+00:00")).astimezone(_VN_TZ)
            key = ts.date().isoformat()
            bucket = days.setdefault(key, {"temps": [], "symbols": [], "hours": []})
            temp = point["data"]["instant"]["details"].get("air_temperature")
            if temp is not None:
                bucket["temps"].append(temp)
                bucket["hours"].append(ts.hour)
            for window in ("next_1_hours", "next_6_hours", "next_12_hours"):
                symbol = point["data"].get(window, {}).get("summary", {}).get("symbol_code")
                if symbol:
                    bucket["symbols"].append(symbol)
                    break

        out: dict[str, tuple[str, str, int, int]] = {}
        for d, bucket in days.items():
            if not bucket["temps"]:
                continue
            # Ngày rìa timeseries (bắt đầu "bây giờ", kết thúc lưng chừng) chỉ có
            # vài giờ dữ liệu → max/min sai lệch nặng. Bỏ ngày phủ dưới 12 tiếng,
            # caller sẽ trả out_of_range thay vì đưa nhiệt độ sai như sự thật.
            if max(bucket["hours"]) - min(bucket["hours"]) < 12:
                continue
            desc, icon = _met_no_label(bucket["symbols"])
            out[d] = (desc, icon, round(max(bucket["temps"])), round(min(bucket["temps"])))
        return out or None
    except Exception as e:
        logger.warning(f"[weather] met.no failed: {e}")
        return None


async def get_forecast(
    target_date: date,
    *,
    lat: float | None = None,
    lon: float | None = None,
    city: str | None = None,
) -> dict:
    """Return weather for target_date at the given location.

    Nguồn chính: Open-Meteo. Fallback: MET Norway khi Open-Meteo lỗi.
    `error` phân biệt nguyên nhân: "api_unavailable" (không gọi được nguồn nào)
    vs "out_of_range" (ngày nằm ngoài cửa sổ dự báo ~10 ngày).
    """
    use_lat  = lat  if lat  is not None else _DEFAULT_LAT
    use_lon  = lon  if lon  is not None else _DEFAULT_LON
    use_city = city if city is not None else _DEFAULT_CITY

    daily = await _fetch_open_meteo(use_lat, use_lon)
    if daily is None:
        daily = await _fetch_met_no(use_lat, use_lon)

    if daily is None:
        return {"city": use_city, "description": "trời đẹp", "icon": "🌤️",
                "temp_max": 30, "temp_min": 26, "error": "api_unavailable"}

    target_str = target_date.isoformat()
    if target_str not in daily:
        return {"city": use_city, "description": "trời đẹp", "icon": "🌤️",
                "temp_max": 30, "temp_min": 26, "error": "out_of_range"}

    desc, icon, t_max, t_min = daily[target_str]
    return {"city": use_city, "description": desc, "icon": icon,
            "temp_max": t_max, "temp_min": t_min, "error": False}
