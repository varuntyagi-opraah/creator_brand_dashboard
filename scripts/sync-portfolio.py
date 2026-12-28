"""Refresh the outreach roster and disclosed work from Opraah's internal CSVs."""

import argparse
import csv
import json
import re
import unicodedata
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "src" / "data"
DISCLOSURE = re.compile(
    r"(.+?) \[(?:Super )?Exclusive\] (\d{4}-\d{2}-\d{2}) "
    r"(https://(?:www\.)?(?:instagram\.com/(?:p|reel|tv)/|youtube\.com/(?:watch\?v=|shorts/)|youtu\.be/)[^\s]+)"
)
CHANNEL = re.compile(r"https?://(?:www\.|m\.)?youtube\.com/(?:@|channel/|c/|user/)[^/?# ]+/?")


def rows(path):
    with path.open(encoding="utf-8-sig", newline="") as source:
        yield from csv.DictReader(source)


def display_name(value):
    return re.sub(r"\s*\S+@\S+\.\S+", "", value).strip()


def brand_key(value):
    return "".join(c for c in unicodedata.normalize("NFKD", value).casefold() if c.isalnum())


def verified_channel(path):
    for line in path.read_text(encoding="utf-8").splitlines():
        if "| Verified |" in line:
            match = re.search(r"https://(?:www\.)?youtube\.com/(?:@|channel/)[\w.-]+", line)
            if match:
                return match.group()
    return ""


def load_roster(root, kb, rows=rows, verified_channel=verified_channel):
    roster = [r for r in rows(kb / "creators_master.csv") if r["set"] in ("Exclusive", "Super Exclusive")]
    counts = Counter(display_name(row["name"]) for row in roster)
    channels = {
        row["instagram"].lower(): row["youtube"]
        for row in rows(root / "exclusive_knowledge_graph/creators_final/index.csv")
        if row["youtube_status"] == "AUDITED" and row["instagram"].startswith("@")
    }
    creators = []
    for row in roster:
        name = display_name(row["name"])
        handle = row["ig_handles"].split(";")[0].strip()
        instagram = f"https://www.instagram.com/{handle[1:]}/" if re.fullmatch(r"@[\w.]+", handle, re.ASCII) else ""
        youtube = channels.get(handle.lower(), "")
        if row["set"] == "Super Exclusive":
            youtube = verified_channel(root / row["file"])
        if not CHANNEL.fullmatch(youtube):
            youtube = ""
        if not name or not (instagram or youtube) or not row["categories"]:
            continue
        # Do not join name-only work records to ambiguous creators.
        if counts[name] > 1:
            name += f" ({handle})"
        creators.append(dict(
            name=name, instagram=instagram, youtube=youtube,
            category=row["categories"], tags=row["tags"],
        ))
    if not creators or len({c["name"] for c in creators}) != len(creators):
        raise ValueError("Empty roster or ambiguous display names")
    return creators


def load_history(kb, creator_names, snapshot, rows=rows):
    brands = snapshot["brands"]
    labels = defaultdict(set)
    metadata = defaultdict(dict)
    for values in brands["rows"]:
        item = dict(zip(brands["fields"], values))
        if item["thirdParty"]:
            key = brand_key(item["name"])
            labels[key].add(item["name"])
            if item["category"]:
                metadata[key]["category"] = item["category"]
            if item["sector"]:
                metadata[key]["sector"] = item["sector"]

    for post in snapshot.get("rosterEvidence", []):
        labels[brand_key(post["brand"])].add(post["brand"])

    # Keep disclosed work for every brand in the roster's history, including
    # brands absent from the non-exclusive research snapshot.
    latest = defaultdict(dict)
    sponsorships = defaultdict(dict)
    for row in rows(kb / "brands_master.csv"):
        key = brand_key(row["brand"])
        sector = row["sector"]
        if sector and sector != "Unclassified":
            metadata[key]["knowledgeSector"] = sector
        for evidence in row["creators_with_disclosed_work_A"].split(" | "):
            match = DISCLOSURE.fullmatch(evidence)
            if not match:
                continue
            name, day, url = match.groups()
            name = display_name(name)
            if name not in creator_names:
                continue
            date.fromisoformat(day)
            proof = dict(brand=row["brand"], sector=sector, date=day, url=url)
            if day > sponsorships[name].get(key, {}).get("date", ""):
                sponsorships[name][key] = proof
            for target in labels.get(key, ()):
                if day > latest[target].get(name, {}).get("date", ""):
                    latest[target][name] = dict(name=name, date=day, url=url)

    history = {
        k: sorted(v.values(), key=lambda item: item["date"], reverse=True)
        for k, v in sorted(latest.items())
    }
    return history, sponsorships, dict(sorted(metadata.items()))


def build_portfolio(root, snapshot, rows=rows, verified_channel=verified_channel):
    kb = root / "opraah_knowledge_base"
    creators = load_roster(root, kb, rows, verified_channel)
    history, sponsorships, metadata = load_history(kb, {item["name"] for item in creators}, snapshot, rows)
    for creator in creators:
        creator["sponsorships"] = sorted(
            sponsorships[creator["name"]].values(),
            key=lambda item: item["date"], reverse=True,
        )
    return dict(creators=creators, partners=list(history), history=history, brandMetadata=metadata)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("knowledge_graphs", type=Path)
    root = parser.parse_args().knowledge_graphs.expanduser()
    snapshot = json.loads((DATA / "roster-research.json").read_text(encoding="utf-8"))
    payload = build_portfolio(root, snapshot)
    output = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    if re.search(r"\w+@[\w.-]+\.[a-z]{2,}", output, re.I):
        raise ValueError("Unexpected email address in portfolio")
    (DATA / "portfolio.json").write_text(output, encoding="utf-8")
    print(f"{len(payload['creators'])} creators and {len(payload['history'])} brand labels with disclosed work")


if __name__ == "__main__":
    main()

