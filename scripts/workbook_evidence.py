"""Project dated, linked collaborations from the master workbook into brand discovery."""
import re
from collections import defaultdict
from datetime import date
from urllib.parse import parse_qs, urlsplit

MASTER_PROOF = re.compile(r"(.+) \[(Exclusive|Super Exclusive|Non-Exclusive)\] (\S+) (https://\S+)")
UNNAMED = re.compile(r"\b(unnamed|unknown|unidentified|not named|not specified)\b", re.I)


def media(url):
    link = urlsplit(url)
    if link.scheme != "https" or link.username or link.password:
        return None
    host = (link.hostname or "").removeprefix("www.")
    parts = link.path.strip("/").split("/")
    if host == "instagram.com" and len(parts) == 2 and parts[0] in ("reel", "p", "tv"):
        if re.fullmatch(r"[\w-]+", parts[1], re.ASCII):
            return "Instagram", "reel" if parts[0] == "reel" else "post", f"https://www.instagram.com/{parts[0]}/{parts[1]}/"
    if host in ("youtube.com", "m.youtube.com", "youtu.be"):
        video = parts[0] if host == "youtu.be" else parse_qs(link.query).get("v", [""])[0]
        if len(parts) == 2 and parts[0] in ("shorts", "live", "embed"):
            video = parts[1]
        if re.fullmatch(r"[\w-]{11}", video, re.ASCII):
            if parts[0] == "shorts":
                return "YouTube", "YouTube Short", "https://www.youtube.com/shorts/" + video
            return "YouTube", "YouTube video", "https://www.youtube.com/watch?v=" + video
    return None


def public_name(value):
    return re.sub(r"\s*\S+@\S+\.\S+|\+?[\d ()-]{10,}\d", "", value).strip()


def brand_evidence(book, table, snapshot):
    accounts = defaultdict(set)
    for values in snapshot["creators"]["rows"]:
        row = dict(zip(snapshot["creators"]["fields"], values))
        if row["account"] and row["status"] == "Scanned":
            accounts[(row["platform"], row["name"].casefold())].add(row["accountKey"])

    creators = defaultdict(list)
    for row in table(book, "Opraah creators"):
        creators[(row["set"], public_name(row["name"]).casefold())].append(row)
    matches = {}
    if "Wrapped matches" in book.sheetnames:
        matches = {(r["Source tab"], r["Source row"]): r for r in table(book, "Wrapped matches")}

    wrapped_profiles = defaultdict(set)
    for row in matches.values():
        for platform in ("Instagram", "YouTube"):
            if row["Master creator"] and row[platform]:
                wrapped_profiles[(platform, row["Master creator"].casefold())].add(urlsplit(row[platform]).path.strip("/"))

    result = []
    def add(name, brand, day, link, detail, source, profile="", sector=""):
        parsed = media(link)
        name = public_name(name)
        if not parsed or not name or not brand or UNNAMED.search(brand):
            return
        try:
            day = date.fromisoformat(day).isoformat()
        except ValueError:
            return
        platform, title, url = parsed
        linked = wrapped_profiles[(platform, name.casefold())]
        if not profile and len(linked) == 1:
            profile = next(iter(linked))
        profile = urlsplit(profile).path.strip("/") if "://" in profile else profile
        known = accounts[(platform, name.casefold())]
        if platform == "Instagram" and re.fullmatch(r"@?[\w.]+", profile, re.ASCII):
            account = "ig:" + profile.lstrip("@").lower()
        elif platform == "YouTube" and profile.startswith("channel/"):
            account = "yt:" + profile.split("/", 1)[1]
        elif len(known) == 1:
            account = next(iter(known))
        else:
            account = platform + ":" + (profile or name).casefold()
        result.append(dict(name=name, brand=brand, date=day, platform=platform, url=url,
                           accountKey=account, title=title, sector=sector, evidence=detail, source=source))

    # More specific post-level evidence takes precedence over the brand summary.
    if "Wrapped brand evidence" in book.sheetnames:
        for row in table(book, "Wrapped brand evidence"):
            if row["Status"] != "Applied":
                continue
            match = matches.get((row["Source tab"], row["Source row"]), {})
            profile = match.get(row["Platform"], "") if match.get("Master creator") == row["Master creator"] else ""
            add(row["Master creator"], row["Master brand"], row["Post date"], row["Post link"],
                row["Disclosure evidence"], "Wrapped brand evidence", profile)

    for row in table(book, "Opraah brands"):
        for text in row["creators_with_disclosed_work_A"].split(" | "):
            proof = MASTER_PROOF.fullmatch(text)
            if not proof:
                continue
            name, cohort, day, url = proof.groups()
            profiles = creators[(cohort, public_name(name).casefold())]
            handle = profiles[0]["ig_handles"] if len(profiles) == 1 and "instagram.com/" in url else ""
            add(name, row["brand"], day, url, "Disclosed collaboration in the brand record.",
                "Opraah brands", handle, row["sector"])
    return result
