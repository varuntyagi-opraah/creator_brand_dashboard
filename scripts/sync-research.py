"""Import a research snapshot from the local, reconciled CSV reports.

Usage: python3 scripts/sync-research.py /path/to/creator_api_research
"""
import argparse
import csv
import json
from datetime import datetime, timezone
from pathlib import Path


def read_csv(path):
    with path.open(encoding="utf-8-sig", newline="") as file:
        return list(csv.DictReader(file))


def number(value):
    if not value:
        return None
    value = value.strip().lower().replace(",", "")
    suffixes = {"k": 1_000, "m": 1_000_000, "b": 1_000_000_000}
    multiplier = suffixes.get(value[-1:], 1)
    if multiplier != 1:
        value = value[:-1]
    try:
        return int(float(value) * multiplier)
    except (ValueError, OverflowError):
        return None


def counts(row, keys):
    return [number(row.get(key)) or 0 for key in keys]


def clip(value, limit=350):
    value = " ".join((value or "").split())
    return value if len(value) <= limit else value[:limit - 1] + "…"


def grade(value):
    return "Review" if value.lower().startswith(("need", "review")) else value


def provisional(method):
    return method.startswith(("exact search", "provisional"))


def pack(records):
    fields = list(records[0]) if records else []
    return {"fields": fields, "rows": [[record[field] for field in fields] for record in records]}


def build_snapshot(root, read_csv=read_csv, generated=None):
    ig = root / "meta_ig_reconciled"

    creators = []
    for row in read_csv(ig / "instagram_account_coverage.csv"):
        handle = row["instagram_handle_extracted"]
        scanned = number(row["posts_scanned"]) or 0
        status = "Scanned" if scanned else ("Identity review" if "identity_review" in row["coverage_status"] else "Unavailable")
        creators.append(dict(
            platform="Instagram", row=row["workbook_row"], name=row["creator_name_workbook"],
            account=handle if status != "Identity review" else "",
            accountKey="ig:" + handle if status != "Identity review" else "ig-row:" + row["workbook_row"],
            url=row["instagram_profile_url_workbook"],
            category="", workbookAudience=number(row["followers_workbook"]), currentAudience=number(row["direct_api_followers"]),
            status=status, identity="Duplicate row" if row["is_duplicate_workbook_row"] == "yes" else "",
            method=row["coverage_status"], scanned=scanned,
            a=number(row["count_A_third_party_brand"]) or 0,
            b=number(row["count_B_own_brand_product_show"]) or 0,
            c=number(row["count_C_no_promotion"]) or 0, review=number(row["count_needs_review"]) or 0,
            snapshot=row["retrieval_date"], role="", duplicate=row["is_duplicate_workbook_row"] == "yes",
            apiMatched=number(row["direct_api_matched_posts"]) or 0,
        ))
    for row in read_csv(root / "youtube_accounts.csv"):
        channel_id = row["channel_id"]
        status = {"scanned": "Scanned", "lookup_failed": "Unavailable", "identity_needs_review": "Identity review"}.get(row["status"], row["status"])
        if row.get("reason") in ("rate_limit_exceeded", "deferred_api_limit"):
            status = "Pending retry"
        a, b, c, review = counts(row, ["A", "B", "C", "review"])
        creators.append(dict(
            platform="YouTube", row=row["row"], name=row["name"], account=row["channel"] or row["handle"].lstrip("'"),
            accountKey="yt:" + channel_id if channel_id else "yt-row:" + row["row"],
            url=("https://www.youtube.com/channel/" + channel_id) if channel_id else row["source_url"],
            category=row["category"], workbookAudience=number(row["workbook_subscribers"]),
            currentAudience=number(row["subscribers"]), status=status,
            identity="Provisional" if row["identity_review"] else "", method=row["identity_method"] or row.get("reason", ""),
            scanned=number(row["scanned"]) or 0, a=a, b=b, c=c, review=review,
            snapshot=row["fetched_utc"][:10], role=row["role"], duplicate=False, apiMatched=None,
        ))

    posts = []
    for row in read_csv(ig / "instagram_post_audit.csv"):
        g = grade(row["classification"])
        caption = row["direct_api_caption"] or row["caption_full_excerpt"] or row["caption_excerpt"]
        posts.append(dict(
            platform="Instagram", accountKey="ig:" + row["creator_handle"], name=row["creator_name_workbook"],
            date=row["post_date"], url=row["permalink"], title=row["format"], grade=g,
            brand=row["all_brands_normalized"] or row["brand_normalized"], sector=row["industry"],
            tier=row["evidence_tier"], identity="Verified" if row["identity_verified_for_counts"] == "yes" else "Review",
            source="API + Meta AI" if row["direct_api_match"] == "yes" else "Meta AI",
            ranked=row["included_in_2026_brand_rankings"] == "yes",
            period=row["reporting_period_2026"] == "in_period_2026",
            evidence=clip(caption if g != "C" else "", 320),
            reason=clip(row["reason"], 180) if g != "C" else "",
            detail=clip(row["cu_insight_excerpt"], 250) if g != "C" and row["evidence_tier"].startswith("content_understanding") else "",
            metric=number(row["direct_api_likes"] or row["likes"]), comments=number(row["direct_api_comments"] or row["comments"]),
        ))
    for row in read_csv(root / "youtube_video_audit.csv"):
        g = grade(row["grade"])
        ranked = g == "A" and row["review_status"] in ("reviewed", "supported by description", "historical evidence corroboration")
        posts.append(dict(
            platform="YouTube", accountKey="yt:" + row["channel_id"], name=row["creator"],
            date=row["date"][:10], url=row["url"], title=clip(row["title"], 160), grade=g,
            brand=row["brand_group"] or row["brand_candidate"], sector=row["sector"],
            tier=row["review_status"], identity="Provisional" if provisional(row["identity_method"]) else "Verified",
            source=row["source"], ranked=ranked, period=row["date"].startswith("2026"),
            evidence=clip(row["proof"], 420) if g != "C" else "",
            reason=row["brand_attribution"], detail="", metric=number(row["views"]), comments=number(row["comments"]),
        ))

    brands = []
    for row in read_csv(ig / "instagram_brand_leads.csv"):
        brands.append(dict(
            platform="Instagram", name=row["brand_normalized"], sector=row["industry"], category=row["product_category"],
            accounts=number(row["distinct_creators"]), posts=number(row["unique_qualifying_posts"]),
            thirdParty=number(row["A_posts_unique"]), own=number(row["B_posts_unique"]),
            captionVerified=number(row["caption_verified_posts"]), explicit=number(row["cu_explicit_posts"]),
            inferred=number(row["cu_inferred_posts"]), review=number(row["needs_review_posts_same_brand_2026_unique"]),
            latest=row["latest_promotion_date_2026"], sample=row["evidence_links_up_to_10"].split("; ", 1)[0],
        ))
    for row in read_csv(root / "reviewed_youtube_brand_leads.csv"):
        brands.append(dict(
            platform="YouTube", name=row["brand"], sector=row.get("sector", ""), category="",
            accounts=number(row["distinct_channels"]), posts=number(row["posts"]), thirdParty=number(row["posts"]),
            own=None, captionVerified=None, explicit=None, inferred=None, review=None,
            latest=row["latest"][:10], sample=row["evidence_urls"].split(" | ", 1)[0],
        ))

    # Retain workbook rows, including duplicates, and the separate companion channels.
    # The audit remains one row per Instagram account/post pair or unique YouTube video.
    return {
        "generated": generated or datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "creators": pack(creators), "posts": pack(posts), "brands": pack(brands),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("research_dir", type=Path)
    args = parser.parse_args()
    root = args.research_dir.expanduser()
    snapshot = build_snapshot(root)
    out = Path(__file__).resolve().parents[1] / "src/data/roster-research.json"
    temp = out.with_suffix(".tmp")
    temp.write_text(json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    temp.replace(out)
    print(f"Synced {len(snapshot['creators']['rows']):,} coverage rows, {len(snapshot['posts']['rows']):,} audit rows, {len(snapshot['brands']['rows']):,} platform brand leads.")


if __name__ == "__main__":
    main()
