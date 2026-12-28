"""Cache small creator portraits using exact account or vendor-code matches."""
import argparse
import base64
from collections import Counter, defaultdict
import csv
import io
import json
from pathlib import Path
import re
import sqlite3
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from concurrent.futures import ThreadPoolExecutor

from PIL import Image, ImageOps

DATA = Path(__file__).resolve().parents[1] / "src" / "data"
MAX_IMAGE_BYTES = 8 * 1024 * 1024


def account(value):
    value = (value or "").strip()
    if value.startswith(("http://", "https://")):
        value = urlparse(value).path.strip("/")
    return value.lstrip("@").casefold()


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def thumbnail(raw, source, kind):
    with Image.open(io.BytesIO(raw)) as image:
        image = ImageOps.exif_transpose(image).convert("RGB")
        if min(image.size) < 48:
            raise ValueError("Image too small")
        image.thumbnail((144, 144), Image.Resampling.LANCZOS)
        output = io.BytesIO()
        image.save(output, "JPEG", quality=85, optimize=True)
    return {"image": "data:image/jpeg;base64," + base64.b64encode(output.getvalue()).decode(),
            "source": source, "kind": kind}


def allowed_image(url):
    parts = urlparse(url)
    host = parts.hostname or ""
    return parts.scheme == "https" and (
        host in {"yt3.ggpht.com", "yt3.googleusercontent.com"} or
        host.endswith((".cdninstagram.com", ".fbcdn.net"))
    )


def fetch(url, source, kind):
    if not allowed_image(url):
        return None
    try:
        with urlopen(Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=12) as response:
            if not allowed_image(response.geturl()):
                return None
            raw = response.read(MAX_IMAGE_BYTES + 1)
        if len(raw) <= MAX_IMAGE_BYTES:
            return thumbnail(raw, source, kind)
    except (OSError, ValueError):
        return None


def channel_photos(root):
    photos = defaultdict(list)
    for tier in ("exclusive", "superexclusive"):
        for path in (root / "knowledge_graphs" / f"{tier}_knowledge_graph" / "youtube_data/channels").glob("*.json"):
            c = read_json(path).get("channel") or {}
            snippet = c.get("snippet") or {}
            image = snippet.get("thumbnails", {}).get("medium") or snippet.get("thumbnails", {}).get("default") or {}
            if not allowed_image(image.get("url", "")):
                continue
            for key in (account(snippet.get("customUrl")), account("channel/" + c["id"]) if c.get("id") else ""):
                if key:
                    photos[key].append(image["url"])
    return photos


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path.home() / "Opraah")
    parser.add_argument("--download-missing", action="store_true")
    args = parser.parse_args()
    root = args.root.expanduser()
    roster = read_json(DATA / "portfolio.json")["creators"]
    upgrade = root / "wrapped_workspace/outputs/web_highlights_2026/portrait_upgrade_codex"
    exact = {account(row["handle"]): row for row in read_json(upgrade / "meta_portraits_codex.json")
             if row["sourceType"] == "Meta Business Discovery"}
    snap = read_json(root / "internal-current/internal-fe/internal-fe/apps/op-wrapped-2026/data/sheet-snapshot.json")
    profiles = {person["id"]: person for person in snap["creators"].values()}
    by_platform = defaultdict(set)
    for person in profiles.values():
        if person.get("notice") or not person.get("portrait"):
            continue
        for item in person["platforms"]:
            handle = account(item.get("handle"))
            if handle:
                by_platform[(item["platform"], handle)].add(person["id"])

    vendor_codes = defaultdict(set)
    for path in (root / "opraah_data").glob("*roster-2026-11-16.csv"):
        with path.open(encoding="utf-8-sig", newline="") as stream:
            for row in csv.DictReader(stream):
                handle = account(row.get("Instagram"))
                if handle and row.get("Vendor Code"):
                    vendor_codes[handle].add(row["Vendor Code"])

    paths = DATA / "creator-portraits.json"
    existing = read_json(paths) if paths.exists() else {}
    result = {}
    missing = []
    for person in roster:
        handle = account(person["instagram"])
        if not handle:
            continue
        match = exact.get(handle)
        if match:
            image = upgrade / "meta" / (match["id"] + ".jpg")
            if image.is_file():
                result[handle] = thumbnail(image.read_bytes(), person["instagram"], "Instagram profile photo")
                continue

        # A unique account or roster vendor code may resolve a Wrapped portrait.
        ids = by_platform[("instagram", handle)].copy()
        if not ids and len(vendor_codes[handle]) == 1:
            vendor = next(iter(vendor_codes[handle]))
            identity = snap["identities"].get("vendor:" + vendor, {})
            if identity.get("id"):
                ids.add(identity["id"])
        if not ids and person["youtube"]:
            ids = by_platform[("youtube", account(person["youtube"]))].copy()
        if len(ids) == 1:
            profile = profiles.get(next(iter(ids)), {})
            data = profile.get("portrait", "")
            if not profile.get("notice") and data.startswith("data:image/"):
                result[handle] = thumbnail(base64.b64decode(data.split(",", 1)[1]), person["instagram"], "Creator portrait")
                continue
        previous = existing.get(handle)
        if previous and previous.get("image", "").startswith("data:image/jpeg;base64,"):
            result[handle] = previous
            continue
        missing.append((handle, person))

    if args.download_missing and missing:
        channel_images = channel_photos(root)
        db_path = root / "opraah_data/insta_scraper/data/opraah.db"
        db = sqlite3.connect(db_path.as_uri() + "?mode=ro&immutable=1", uri=True)
        try:
            ig_urls = {handle: [row[0] for row in db.execute(
                "select profile_pic_url from profile_snapshot where lower(username)=? and profile_pic_url is not null "
                "order by observed_at desc limit 1", (handle,))] for handle, _ in missing}
        finally:
            db.close()

        def resolve(pair):
            handle, person = pair
            for url in ig_urls[handle]:
                photo = fetch(url, person["instagram"], "Instagram profile photo")
                if photo:
                    return handle, photo
            urls = set(channel_images.get(account(person["youtube"]), []))
            if len(urls) == 1:
                return handle, fetch(next(iter(urls)), person["youtube"], "YouTube channel photo")
            return handle, None

        with ThreadPoolExecutor(max_workers=5) as pool:
            for handle, photo in pool.map(resolve, missing):
                if photo:
                    result[handle] = photo

    paths.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{len(result)} of {len(roster)} roster creators have portraits: {dict(Counter(x['kind'] for x in result.values()))}")
    print("Unavailable:", ", ".join(person["name"] + " (@" + handle + ")" for handle, person in missing if handle not in result))


if __name__ == "__main__":
    main()
