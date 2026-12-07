"""Refresh U.S. TikTok Shop picks from the public daily page and rolling download."""
from datetime import datetime, timezone
from hashlib import blake2s
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen

FEED = "https://deviantly.ai/trending/products.json"
SOURCE_PAGE = "https://deviantly.ai/trending/products"
DAILY_PAGE = SOURCE_PAGE + "/today"
SNAPSHOT = Path(__file__).with_name("market-trends.json")


def timestamp_of(value):
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def normalize(feed):
    if feed.get("market") != "US" or feed.get("list") != "products":
        raise ValueError("The download is not the U.S. product ranking.")
    timestamp = timestamp_of(feed["data_to"])
    if timestamp.tzinfo is None or timestamp > datetime.now(timezone.utc):
        raise ValueError("Invalid feed timestamp.")
    rows = []
    for item in feed["rows"]:
        product_id = str(item.get("product_id", ""))
        rank = item.get("rank")
        name = item.get("name")
        if not isinstance(name, str) or not name.strip() or not re.fullmatch(r"\d{15,24}", product_id):
            continue
        if not isinstance(rank, int) or not 1 <= rank <= 20:
            continue
        price = item.get("price_usd")
        rows.append({
            "id": product_id, "rank": rank, "name": name.strip()[:180],
            "seller": str(item.get("shop_name") or "")[:75],
            "category": str(item.get("category_path") or item.get("niche") or "General merchandise")[:180],
            "price": round(price, 2) if isinstance(price, (int, float)) and 1 <= price <= 500 and not item.get("price_flag") else None,
        })
    if len(rows) < 12 or len({row["id"] for row in rows}) != len(rows) or len({row["rank"] for row in rows}) != len(rows):
        raise ValueError("The ranking is incomplete or has duplicate entries.")
    return {
        "source": "Deviantly Track", "market": "US", "source_url": SOURCE_PAGE,
        "window": feed["window"], "data_to": feed["data_to"], "products": sorted(rows, key=lambda row: row["rank"]),
    }


class DailyRanking(HTMLParser):
    def __init__(self):
        super().__init__()
        self.schema = []
        self.in_schema = False
        self.rows = []
        self.row = None
        self.cell = None

    def handle_starttag(self, tag, attrs):
        if tag == "script":
            self.in_schema = dict(attrs).get("type") == "application/ld+json"
        elif tag == "tr":
            self.row = []
        elif tag == "td" and self.row is not None:
            self.cell = []

    def handle_endtag(self, tag):
        if tag == "script":
            self.in_schema = False
        elif tag == "td" and self.cell is not None and self.row is not None:
            self.row.append(" ".join("".join(self.cell).split()))
            self.cell = None
        elif tag == "tr" and self.row is not None:
            if len(self.row) >= 5 and self.row[0].isdigit():
                self.rows.append(self.row)
            self.row = None

    def handle_data(self, data):
        if self.in_schema:
            self.schema.append(json.loads(data))
        elif self.cell is not None:
            self.cell.append(data)


def normalize_daily(html, rolling=None):
    parser = DailyRanking()
    parser.feed(html)
    daily_page = next(packet for packet in parser.schema if "@graph" in packet)
    graphs = {packet["@type"]: packet for packet in daily_page["@graph"]}
    dataset, page = graphs["Dataset"], graphs["CollectionPage"]
    first, last = dataset["temporalCoverage"].split("/")
    start, end = timestamp_of(first), timestamp_of(last)
    if (dataset["spatialCoverage"] != "United States" or page["url"] != DAILY_PAGE
            or start.tzinfo is None or end.tzinfo is None or start.date() != end.date()
            or not start <= end <= datetime.now(timezone.utc)):
        raise ValueError("Invalid dates or market in daily ranking.")
    by_rank = {int(row[0]): row for row in parser.rows}
    prior = {row["name"].casefold(): row for row in (rolling or {}).get("products", [])}
    products = []
    for item in page["mainEntity"]["itemListElement"]:
        rank, name = item["position"], " ".join(item["name"].split()).strip()
        if not isinstance(rank, int) or not 1 <= rank <= 20 or not name:
            continue
        row = by_rank.get(rank)
        # Some listings show two thumbnail initials before the name.
        name_start = row[1].find(name) if row is not None else -1
        if not 0 <= name_start <= 3:
            continue
        base = prior.get(name.casefold(), {})
        seller, _, niche = row[1][name_start+len(name):].strip().partition(" · ")
        digits = re.search(r"/products/(\d{15,24})-", item.get("url", ""))
        product_id = digits[1] if digits else base.get("id") or "daily-" + blake2s(
            (name.casefold()+":"+seller.casefold()).encode(), digest_size=8).hexdigest()
        price_text = row[4].replace(",", "")
        price = float(price_text[1:]) if re.fullmatch(r"\$\d+(?:\.\d{2})?", price_text) else None
        products.append({"id": product_id, "rank": rank, "name": name[:180], "seller": (seller or base.get("seller", ""))[:75],
                         "category": base.get("category") or niche[:120] or "General merchandise",
                         "price": price if price is not None and 1 <= price <= 500 else None})
    if len(products) < 12 or len({row["id"] for row in products}) != len(products) or len({row["rank"] for row in products}) != len(products):
        raise ValueError("Invalid product count or duplicates in daily ranking.")
    return {"source": "Deviantly Track", "market": "US", "source_url": DAILY_PAGE, "data_to": last,
            "window": {"start": start.date().isoformat(), "end": end.date().isoformat(), "days": 1},
            "products": sorted(products, key=lambda row: row["rank"])}


def fetch(url, accept):
    request = Request(url, headers={"Accept": accept, "User-Agent": "GoGlobal/1.0 daily market snapshot"})
    with urlopen(request, timeout=9) as response:
        return response.read(420000)


def download():
    rolling = None
    try:
        rolling = normalize(json.loads(fetch(FEED, "application/json")))
    except (OSError, TypeError, ValueError, KeyError):
        pass
    try:
        daily = normalize_daily(fetch(DAILY_PAGE, "text/html").decode(), rolling)
    except (OSError, TypeError, ValueError, KeyError, StopIteration):
        if rolling:
            return rolling
        raise ValueError("No valid public TikTok Shop snapshot is available.") from None
    return max(filter(None, (daily, rolling)), key=snapshot_key)


def snapshot_key(snapshot):
    return timestamp_of(snapshot["data_to"]), snapshot.get("window", {}).get("days") == 1


def refresh():
    snapshot = download()
    if SNAPSHOT.exists():
        previous = json.loads(SNAPSHOT.read_text(encoding="utf-8"))
        if snapshot_key(snapshot) < snapshot_key(previous):
            raise ValueError("The download is older than the current snapshot.")
        if snapshot == previous:
            print(f"Snapshot already current through {snapshot['data_to']}")
            return
    pending = SNAPSHOT.with_suffix(".json.tmp")
    pending.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    pending.replace(SNAPSHOT)
    print(f"Saved {len(snapshot['products'])} SKUs through {snapshot['data_to']}")


if __name__ == "__main__":
    refresh()
