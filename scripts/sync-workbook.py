"""Read the master workbook and atomically refresh the dashboard's browser-safe data."""
import argparse
import fcntl
import json
import os
import re
import runpy
import tempfile

from workbook_evidence import brand_evidence
from datetime import date, datetime, timezone
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
APP = SCRIPTS.parent
MASTER = APP.parents[1] / "outputs/sponsor-dashboard/Opraah Sponsor Data.xlsx"
CACHE = APP / ".workbook-cache/data.json"
TABS = {
    "instagram_account_coverage.csv": "IG accounts",
    "instagram_post_audit.csv": "IG posts",
    "instagram_brand_leads.csv": "IG brands",
    "youtube_accounts.csv": "YT accounts",
    "youtube_video_audit.csv": "YT videos",
    "reviewed_youtube_brand_leads.csv": "YT brands",
    "creators_master.csv": "Opraah creators",
    "brands_master.csv": "Opraah brands",
    "index.csv": "Exclusive channels",
}


def cell_text(value):
    if value is None:
        return ""
    if isinstance(value, datetime) and value.time() == datetime.min.time():
        return value.date().isoformat()
    if isinstance(value, date):
        return value.isoformat()
    return str(value)


def table(book, name):
    sheet = book[name]
    sheet.reset_dimensions()  # Also read rows appended outside the original range.
    it = iter(sheet.values)
    header = list(next(it))
    while header and header[-1] is None:
        header.pop()
    if not header or None in header or len(set(header)) != len(header):
        raise ValueError(f"{name} has a missing or repeated column header")
    for cells in it:
        if any(v is not None for v in cells):
            row = dict.fromkeys(header, "")
            row.update(zip(header, map(cell_text, cells)))
            yield row


def transform(path):
    from openpyxl import load_workbook

    research = runpy.run_path(str(SCRIPTS / "sync-research.py"))
    roster = runpy.run_path(str(SCRIPTS / "sync-portfolio.py"))
    book = load_workbook(path, read_only=True, data_only=True)
    try:
        def rows(source):
            return table(book, TABS[source.name])

        channels = {r["file"]: r["youtube"] for r in table(book, "Super exclusive channels")}
        stamp = datetime.fromtimestamp(path.stat().st_mtime, timezone.utc).isoformat(timespec="seconds")
        snapshot = research["build_snapshot"](Path("."), rows, stamp)
        if not all(snapshot[k]["rows"] for k in ("creators", "brands", "posts")):
            raise ValueError("The research tabs contain no creators, brands or posts")
        snapshot["rosterEvidence"] = brand_evidence(book, table, snapshot)
        portfolio = roster["build_portfolio"](Path("."), snapshot, rows, lambda f: channels.get(str(f), ""))
        if re.search(r"\w+@[\w.-]+\.[a-z]{2,}", json.dumps(portfolio), re.I):
            raise ValueError("Unexpected email address in the public portfolio")
        return {"research": snapshot, "portfolio": portfolio}
    finally:
        book.close()


def signature(path):
    info = path.stat()
    return [str(path.resolve()), info.st_mtime_ns, info.st_size, info.st_ino,
            *(p.stat().st_mtime_ns for p in (Path(__file__), SCRIPTS / "sync-portfolio.py", SCRIPTS / "sync-research.py", SCRIPTS / "workbook_evidence.py"))]


def sync(path, output):
    output.parent.mkdir(parents=True, exist_ok=True)
    with (output.parent / (output.name + ".lock")).open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        state = output.with_suffix(".stamp")
        key = signature(path)
        if output.exists() and state.exists() and state.read_text() == json.dumps(key):
            return
        data = transform(path)
        if signature(path) != key:
            raise ValueError("The workbook changed during import. Save again or retry the refresh.")
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=output.parent, delete=False) as staged:
            try:
                json.dump(data, staged, ensure_ascii=False, separators=(",", ":"))
                staged.close()
                os.replace(staged.name, output)
            finally:
                Path(staged.name).unlink(missing_ok=True)
        state.write_text(json.dumps(key))
        print(f"Imported {len(data['research']['posts']['rows']):,} audit rows and {len(data['portfolio']['creators'])} roster creators from Excel.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", nargs="?", type=Path, default=os.getenv("OPRAAH_WORKBOOK", MASTER))
    parser.add_argument("--output", type=Path, default=CACHE)
    args = parser.parse_args()
    sync(args.workbook, args.output)

