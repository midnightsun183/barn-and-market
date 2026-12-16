#!/usr/bin/env python3
"""Export every GetRawMilk.com listing to an Excel workbook.

Needs only Python 3.10+ and `requests`.

How it works
  1. Opens the site's map page and follows it to the listing index (all farms).
  2. Visits each farm's page for phone, email, address, website, products, etc.
  3. Writes ~/downloads/getrawmilk_farms_<date>.xlsx

Parsed pages are cached in cache.sqlite3 next to this script, so an interrupted
run resumes where it stopped. Entries older than --max-age-days are re-fetched.

Usage
  python3 getrawmilk_scraper.py                 # everything (about 50 minutes)
  python3 getrawmilk_scraper.py --limit 25      # quick test
  python3 getrawmilk_scraper.py --country US --state PA
"""
from __future__ import annotations

import argparse
import json
import re
import sqlite3
import sys
import threading
import time
import zipfile
from collections import Counter
from concurrent.futures import FIRST_COMPLETED, ThreadPoolExecutor, wait
from datetime import date, datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, urljoin, urlparse
from xml.sax.saxutils import escape, quoteattr

import requests

BASE = "https://getrawmilk.com"
USER_AGENT = "getrawmilk-exporter/1.0 (python-requests)"
CACHE_PATH = Path(__file__).resolve().parent / "cache.sqlite3"
PARSER_VERSION = 1  # bump when parse_listing() changes, to invalidate the cache
MAX_ATTEMPTS = 5
MAX_CONSECUTIVE_FAILURES = 25

SOCIAL_HOSTS = {
    "facebook.com": "Facebook", "fb.com": "Facebook", "instagram.com": "Instagram",
    "youtube.com": "YouTube", "youtu.be": "YouTube", "tiktok.com": "TikTok",
    "twitter.com": "X / Twitter", "x.com": "X / Twitter",
}

# (column header, width)
COLUMNS = [
    ("Name", 34), ("Type", 10), ("Phone", 19), ("Alt Phone", 19), ("Email", 32),
    ("Website", 34), ("Street Address", 30), ("City", 20), ("State / Region", 18),
    ("Postal Code", 12), ("Country", 16), ("Full Address", 44),
    ("Latitude", 11), ("Longitude", 11), ("Species", 20), ("Products", 48),
    ("Features", 26), ("Description", 60), ("More Info", 60),
    ("Milk Sourced From", 34), ("Facebook", 32), ("Instagram", 32), ("YouTube", 28),
    ("TikTok", 28), ("X / Twitter", 28), ("Other Social", 28),
    ("Last Updated", 13), ("Listing URL", 48), ("Detail Page", 14),
]
LINK_COLUMNS = {"Website", "Listing URL", "Facebook"}
WRAP_COLUMNS = {"Description", "More Info", "Products"}


# ------------------------------------------------------------------------ http

class NotFound(Exception):
    """The listing page no longer exists."""


class Client:
    """Thread-safe HTTP client with one shared rate limit, retries and backoff."""

    def __init__(self, rate: float):
        self.interval = 1.0 / rate
        self.lock = threading.Lock()
        self.next_slot = 0.0
        self.local = threading.local()

    def _session(self) -> requests.Session:
        if not hasattr(self.local, "session"):
            self.local.session = requests.Session()
            self.local.session.headers["User-Agent"] = USER_AGENT
        return self.local.session

    def _wait_turn(self) -> None:
        with self.lock:
            slot = max(self.next_slot, time.monotonic())
            self.next_slot = slot + self.interval
        time.sleep(max(0.0, slot - time.monotonic()))

    def _pause_everyone(self, seconds: float) -> None:
        with self.lock:
            self.next_slot = max(self.next_slot, time.monotonic() + seconds)

    def get(self, url: str) -> requests.Response:
        error = "unknown error"
        for attempt in range(MAX_ATTEMPTS):
            self._wait_turn()
            delay = 2.0 ** attempt
            try:
                resp = self._session().get(url, timeout=(10, 60))
            except requests.RequestException as exc:
                error = f"{type(exc).__name__}: {exc}"
            else:
                if resp.status_code in (404, 410):
                    raise NotFound(f"HTTP {resp.status_code}")
                if resp.ok:
                    return resp
                error = f"HTTP {resp.status_code}"
                if resp.status_code != 429 and resp.status_code < 500:
                    break  # retrying will not help
                if resp.status_code in (429, 503):
                    retry_after = resp.headers.get("Retry-After", "")
                    if retry_after.isdigit():
                        delay = max(delay, min(int(retry_after), 300))
                    self._pause_everyone(delay)
            if attempt < MAX_ATTEMPTS - 1:
                time.sleep(delay)
        raise RuntimeError(error)


class Cache:
    """Parsed listings by slug. Only used from the main thread."""

    def __init__(self, path: Path):
        self.db = sqlite3.connect(path)
        self.db.execute(
            "CREATE TABLE IF NOT EXISTS listing"
            " (slug TEXT PRIMARY KEY, version INT, fetched REAL, data TEXT)")

    def load(self, max_age_days: float) -> dict[str, dict]:
        rows = self.db.execute(
            "SELECT slug, data FROM listing WHERE version = ? AND fetched >= ?",
            (PARSER_VERSION, time.time() - max_age_days * 86400))
        return {slug: json.loads(data) for slug, data in rows}

    def save(self, slug: str, data: dict) -> None:
        with self.db:
            self.db.execute("INSERT OR REPLACE INTO listing VALUES (?, ?, ?, ?)",
                            (slug, PARSER_VERSION, time.time(), json.dumps(data)))


# --------------------------------------------------------------------- parsing

VOID_TAGS = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link",
             "meta", "source", "track", "wbr"}
BLOCK_TAGS = {"p", "li", "h1", "h2", "h3", "h4", "div", "ul", "ol"}


class Node:
    def __init__(self, tag: str, attrs: dict[str, str]):
        self.tag, self.attrs, self.children = tag, attrs, []
        self.classes = set(attrs.get("class", "").split())

    def walk(self):
        for child in self.children:
            if isinstance(child, Node):
                yield child
                yield from child.walk()

    def all(self, tag: str | None = None, cls: str | None = None) -> list[Node]:
        return [n for n in self.walk()
                if (tag is None or n.tag == tag) and (cls is None or cls in n.classes)]

    def first(self, tag: str | None = None, cls: str | None = None) -> Node | None:
        return next(iter(self.all(tag, cls)), None)

    def raw_text(self, skip: str | None = None) -> str:
        parts = []
        for child in self.children:
            if isinstance(child, str):
                parts.append(child)
            elif child.tag == "br":
                parts.append("\n")
            elif child.tag not in ("script", "style", "svg") and skip not in child.classes:
                text = child.raw_text(skip)
                parts.append(f"\n{text}\n" if child.tag in BLOCK_TAGS else text)
        return "".join(parts)

    def text(self, skip: str | None = None) -> str:
        """Text on a single line."""
        return clean(self.raw_text(skip))

    def lines(self) -> list[str]:
        return [ln for ln in map(clean, self.raw_text().split("\n")) if ln]


class TreeBuilder(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("root", {})
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = Node(tag, {k: v or "" for k, v in attrs})
        self.stack[-1].children.append(node)
        if tag not in VOID_TAGS:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.stack[-1].children.append(Node(tag, {k: v or "" for k, v in attrs}))

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        self.stack[-1].children.append(data)


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def social_network(url: str) -> str:
    try:
        host = (urlparse(url).hostname or "").lower()
    except ValueError:
        host = ""
    for domain, name in SOCIAL_HOSTS.items():
        if host == domain or host.endswith("." + domain):
            return name
    return "Other Social"


def split_address(lines: list[str], city: str, country: str) -> tuple[str, str]:
    """Return (street, postal code). Pages show: street / city, state / country postal."""
    postal, body = "", list(lines)
    if body and country and body[-1].startswith(country):
        postal = body.pop()[len(country):].strip(" ,")
    if body and city and body[-1].startswith(city):
        body.pop()
    street = ", ".join(body)
    return ("" if street.lower() == "contact for details" else street), postal


def parse_listing(html: str, city: str, country: str) -> dict:
    builder = TreeBuilder()
    builder.feed(html)
    builder.close()
    main = builder.root.first(cls="listing-detail-main")
    if main is None:
        raise ValueError("page layout not recognised")
    name = main.first("h1", "listing-name")
    if name is None:
        raise ValueError("page layout not recognised")

    out: dict[str, str] = {"Name": name.text()}
    tags = main.all(cls="tag")
    products = [t.text() for t in tags if "tag--species" in t.classes]
    other = [t.text() for t in tags if "tag--species" not in t.classes]
    out["Products"] = ", ".join(dict.fromkeys(products))
    out["Type"] = ", ".join(t for t in other if t in ("Farm", "Outlet"))
    out["Features"] = ", ".join(t for t in other if t not in ("Farm", "Outlet"))

    social: dict[str, list[str]] = {}
    for item in main.all("li", "listing-info-item"):
        heading = item.first(cls="listing-info-heading")
        title = heading.text().lower() if heading else ""
        links = [a for a in item.all("a") if a.attrs.get("href")]
        if title == "website":
            out["Website"] = ", ".join(a.attrs["href"].strip() for a in links)
        elif title == "contact info":
            phones, emails = [], []
            for a in links:
                href = a.attrs["href"].strip()
                if href.startswith("tel:"):
                    phones.append(a.text(skip="listing__alt-phone-label") or href[4:])
                elif href.startswith("mailto:"):
                    emails.append(a.text() or href[7:])
            out["Phone"] = phones[0] if phones else ""
            out["Alt Phone"] = ", ".join(phones[1:])
            out["Email"] = ", ".join(emails)
        elif title == "social media":
            for a in links:
                href = a.attrs["href"].strip()
                social.setdefault(social_network(href), []).append(href)
        elif title == "location":
            address = item.first(cls="listing-info-address-text")
            if address:
                lines = address.lines()
                out["Full Address"] = ", ".join(lines)
                out["Street Address"], out["Postal Code"] = split_address(lines, city, country)
    out.update({network: ", ".join(urls) for network, urls in social.items()})

    more = []
    for section in main.all(cls="listing-long-text"):
        body = section.first(cls="listing-description")
        if body is None:
            continue
        heading = next((c for c in section.children
                        if isinstance(c, Node) and c.tag == "h2"), None)
        if heading and heading.text().lower() == "description":
            out["Description"] = "\n".join(body.lines())
        else:
            more.append("\n".join(body.lines()))
    out["More Info"] = "\n\n".join(more)

    for section in main.all(cls="listing-related-section"):
        heading = section.first("h2")
        if heading and "comes from" in heading.text():
            out["Milk Sourced From"] = "; ".join(
                " - ".join(n.text() for n in li.walk()
                           if n.classes & {"listing-links-name", "listing-links-location"})
                for li in section.all("li", "listing-links-item"))

    modified = main.first(cls="listing-last-modified")
    stamp = modified.first("time") if modified else None
    out["Last Updated"] = stamp.attrs.get("datetime", "")[:10] if stamp else ""
    return {k: v for k, v in out.items() if v}


# -------------------------------------------------------------------- crawling

def load_index(client: Client) -> list[dict]:
    """Find the listing index through the map page, then download it."""
    page = client.get(f"{BASE}/map").text
    match = re.search(r"__listingsUrl\s*=\s*[\"']([^\"']+)", page)
    path = match.group(1).replace("\\/", "/") if match else "/map/listings.json"
    listings = client.get(urljoin(BASE, path)).json()
    if not isinstance(listings, list) or not listings:
        raise RuntimeError("the listing index was empty or in an unexpected format")
    return list({item["slug"]: item for item in listings if item.get("slug")}.values())


def listing_url(slug: str) -> str:
    return f"{BASE}/map/{quote(slug, safe='')}"


def fetch_listing(client: Client, item: dict) -> dict:
    loc = item.get("location") or {}
    html = client.get(listing_url(item["slug"])).content.decode("utf-8", "replace")
    return parse_listing(html, loc.get("city") or "", loc.get("country") or "")


def crawl(client: Client, todo: list[dict], workers: int, cache: Cache,
          details: dict[str, dict]) -> dict[str, str]:
    """Fetch each listing into `details`; return {slug: error} for failures."""
    failures: dict[str, str] = {}
    streak = done = 0
    started = time.monotonic()
    queue = iter(todo)
    running: dict = {}
    pool = ThreadPoolExecutor(workers)

    def refill() -> None:
        while len(running) < workers * 2 and (item := next(queue, None)) is not None:
            running[pool.submit(fetch_listing, client, item)] = item["slug"]

    try:
        refill()
        while running:
            finished, _ = wait(running, return_when=FIRST_COMPLETED)
            for future in finished:
                slug = running.pop(future)
                done += 1
                try:
                    details[slug] = future.result()
                    cache.save(slug, details[slug])
                    streak = 0
                except NotFound as exc:
                    failures[slug] = str(exc)
                except Exception as exc:  # one bad page must not end the run
                    failures[slug] = str(exc)
                    streak += 1
                if done % 100 == 0 or done == len(todo):
                    left = (time.monotonic() - started) / done * (len(todo) - done)
                    print(f"  {done:,}/{len(todo):,} pages, {len(failures)} failed, "
                          f"about {left / 60:.0f} min left", flush=True)
            if streak >= MAX_CONSECUTIVE_FAILURES:
                print(f"Stopping early: {streak} failures in a row "
                      f"(last: {list(failures.values())[-1]}). Re-run later to resume.")
                break
            refill()
    except KeyboardInterrupt:
        print("\nInterrupted; exporting what has been collected. Re-run to resume.")
    finally:
        pool.shutdown(wait=True, cancel_futures=True)
    return failures


# ----------------------------------------------------------------------- excel

# Cell styles, by index into cellXfs in STYLES_XML
PLAIN, HEADER, WRAP, LINK, DATE, BOLD = range(6)
MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
PKG_NS = "http://schemas.openxmlformats.org/package/2006"
XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
STYLES_XML = f"""{XML_HEAD}<styleSheet xmlns="{MAIN_NS}">
<numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/></numFmts>
<fonts count="4">
<font><sz val="11"/><name val="Calibri"/></font>
<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
<font><u/><sz val="11"/><color rgb="FF0563C1"/><name val="Calibri"/></font>
<font><b/><sz val="11"/><name val="Calibri"/></font>
</fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF2F5D50"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="6">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="top"/></xf>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left" vertical="top"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>"""

BAD_XML = re.compile("[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff￾￿]")
SAFE_URL = re.compile(r"https?://[\w.-]+(?::\d+)?(?:[/?](?:[\w\-.~:/?@!$&'()*+,;=]|%[0-9A-Fa-f]{2})*)?",
                      re.ASCII)


def column_letter(n: int) -> str:
    letters = ""
    while n:
        n, rem = divmod(n - 1, 26)
        letters = chr(65 + rem) + letters
    return letters


def cell_xml(ref: str, value, style: int) -> str:
    if isinstance(value, date):
        value = (value - date(1899, 12, 30)).days
    if isinstance(value, (int, float)):
        return f'<c r="{ref}" s="{style}"><v>{value}</v></c>'
    # Inline strings are always literal text, so site content can't become a formula.
    text = escape(BAD_XML.sub("", str(value))[:32767])
    return f'<c r="{ref}" s="{style}" t="inlineStr"><is><t xml:space="preserve">{text}</t></is></c>'


def sheet_xml(rows: list[list[tuple]], widths: list[float], *, table: bool) -> tuple[str, str]:
    """Build a sheet and its relationships. Each cell is (value, style, url or None)."""
    body, links, rels = [], [], []
    for r, row in enumerate(rows, 1):
        cells = []
        for c, (value, style, url) in enumerate(row, 1):
            if value in (None, ""):
                continue
            ref = f"{column_letter(c)}{r}"
            cells.append(cell_xml(ref, value, style))
            if url:
                rid = f"rId{len(rels) + 1}"
                links.append(f'<hyperlink ref="{ref}" r:id="{rid}"/>')
                rels.append(f'<Relationship Id="{rid}" Type="{REL_NS}/hyperlink" '
                            f'Target={quoteattr(url)} TargetMode="External"/>')
        height = ' ht="45" customHeight="1"' if table and r > 1 else ""
        body.append(f'<row r="{r}"{height}>{"".join(cells)}</row>')
    view = ('<sheetViews><sheetView workbookViewId="0" tabSelected="1"><pane xSplit="1" ySplit="1" '
            'topLeftCell="B2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>'
            if table else "")
    cols = "".join(f'<col min="{i}" max="{i}" width="{w}" customWidth="1"/>'
                   for i, w in enumerate(widths, 1))
    filt = f'<autoFilter ref="A1:{column_letter(len(widths))}{len(rows)}"/>' if table else ""
    sheet = (f'{XML_HEAD}<worksheet xmlns="{MAIN_NS}" xmlns:r="{REL_NS}">{view}<cols>{cols}</cols>'
             f'<sheetData>{"".join(body)}</sheetData>{filt}'
             f'{"<hyperlinks>" + "".join(links) + "</hyperlinks>" if links else ""}</worksheet>')
    return sheet, f'{XML_HEAD}<Relationships xmlns="{PKG_NS}/relationships">{"".join(rels)}</Relationships>'


def write_workbook(path: Path, sheets: list[tuple[str, str, str]]) -> None:
    """Write [(name, sheet xml, rels xml)] as an .xlsx file."""
    office = "application/vnd.openxmlformats-officedocument.spreadsheetml"
    numbers = range(1, len(sheets) + 1)
    types = "".join(f'<Override PartName="/xl/worksheets/sheet{i}.xml" '
                    f'ContentType="{office}.worksheet+xml"/>' for i in numbers)
    names = "".join(f'<sheet name={quoteattr(s[0])} sheetId="{i}" r:id="rId{i}"/>'
                    for i, s in enumerate(sheets, 1))
    rels = "".join(f'<Relationship Id="rId{i}" Type="{REL_NS}/worksheet" '
                   f'Target="worksheets/sheet{i}.xml"/>' for i in numbers)
    files = {
        "[Content_Types].xml":
            f'{XML_HEAD}<Types xmlns="{PKG_NS}/content-types">'
            f'<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            f'<Default Extension="xml" ContentType="application/xml"/>'
            f'<Override PartName="/xl/workbook.xml" ContentType="{office}.sheet.main+xml"/>'
            f'<Override PartName="/xl/styles.xml" ContentType="{office}.styles+xml"/>{types}</Types>',
        "_rels/.rels":
            f'{XML_HEAD}<Relationships xmlns="{PKG_NS}/relationships"><Relationship Id="rId1" '
            f'Type="{REL_NS}/officeDocument" Target="xl/workbook.xml"/></Relationships>',
        "xl/workbook.xml":
            f'{XML_HEAD}<workbook xmlns="{MAIN_NS}" xmlns:r="{REL_NS}"><sheets>{names}</sheets></workbook>',
        "xl/_rels/workbook.xml.rels":
            f'{XML_HEAD}<Relationships xmlns="{PKG_NS}/relationships">{rels}<Relationship '
            f'Id="rId{len(sheets) + 1}" Type="{REL_NS}/styles" Target="styles.xml"/></Relationships>',
        "xl/styles.xml": STYLES_XML,
    }
    for i, (_, sheet, sheet_rels) in enumerate(sheets, 1):
        files[f"xl/worksheets/sheet{i}.xml"] = sheet
        files[f"xl/worksheets/_rels/sheet{i}.xml.rels"] = sheet_rels
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".partial")
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zf:
        for name, content in files.items():
            zf.writestr(name, content)
    tmp.replace(path)


def build_row(item: dict, detail: dict | None, error: str | None) -> dict:
    """Combine index data with the farm page; the page wins where both have a value."""
    loc = item.get("location") or {}
    lon, lat = ((loc.get("coordinates") or []) + [None, None])[:2]
    products = {s: v for s, v in (item.get("products") or {}).items() if isinstance(v, dict) and v}
    labels = {"a2": "A2 Milk", "icecream": "Ice Cream"}
    row = {
        "Name": clean(item.get("name") or ""),
        "Type": "Outlet" if item.get("isRetail") else "Farm",
        "City": loc.get("city"), "State / Region": loc.get("state"),
        "Country": loc.get("country"), "Latitude": lat, "Longitude": lon,
        "Species": ", ".join(s.title() for s in products),
        "Products": ", ".join(f"{s.title()} {labels.get(p, p.title())}"
                              for s, v in products.items() for p, on in v.items() if on),
        "Listing URL": listing_url(item["slug"]),
        "Detail Page": "OK" if detail is not None else (error or "Not fetched"),
    }
    row.update(detail or {})
    if row.get("Last Updated"):
        try:
            row["Last Updated"] = date.fromisoformat(row["Last Updated"])
        except ValueError:
            pass  # keep the text as shown
    return row


def export(rows: list[dict], path: Path, total_indexed: int) -> None:
    farms = [[(name, HEADER, None) for name, _ in COLUMNS]]
    for row in rows:
        cells = []
        for name, _ in COLUMNS:
            value = row.get(name)
            url = (value if name in LINK_COLUMNS and value and len(value) < 2000
                   and SAFE_URL.fullmatch(value) else None)
            style = (LINK if url else WRAP if name in WRAP_COLUMNS
                     else DATE if isinstance(value, date) else PLAIN)
            cells.append((value, style, url))
        farms.append(cells)

    info = [("Source", BASE), ("Exported", f"{datetime.now():%Y-%m-%d %H:%M}"),
            ("Listings on site", total_indexed), ("Listings in this file", len(rows)),
            ("Detail pages not retrieved", sum(r["Detail Page"] != "OK" for r in rows))]
    info += [(f"With {n.lower()}", sum(bool(r.get(n)) for r in rows))
             for n in ("Phone", "Email", "Website", "Street Address", "Products")]
    info += [("", ""), ("Country", "Listings")]
    info += Counter(r.get("Country") or "(none)" for r in rows).most_common()
    summary = [[(label, BOLD if i < 10 or label == "Country" else PLAIN, None), (value, PLAIN, None)]
               for i, (label, value) in enumerate(info)]

    write_workbook(path, [
        ("Farms", *sheet_xml(farms, [w for _, w in COLUMNS], table=True)),
        ("Summary", *sheet_xml(summary, [34, 28], table=False)),
    ])


def main() -> int:
    ap = argparse.ArgumentParser(description="Export GetRawMilk.com listings to Excel.")
    ap.add_argument("--output", type=Path, help="default: ~/downloads/getrawmilk_farms_<date>.xlsx")
    ap.add_argument("--country", help="only this country as named on the site, e.g. US")
    ap.add_argument("--state", help="only this state/region, e.g. PA")
    ap.add_argument("--farms-only", action="store_true", help="skip stores and drop-off outlets")
    ap.add_argument("--limit", type=int, help="only the first N matching listings")
    ap.add_argument("--rate", type=float, default=4.0, help="max requests per second (default 4)")
    ap.add_argument("--workers", type=int, default=4, help="parallel downloads (default 4)")
    ap.add_argument("--max-age-days", type=float, default=7,
                    help="re-fetch cached pages older than this (default 7; 0 = all)")
    args = ap.parse_args()
    if args.rate <= 0 or args.workers < 1:
        ap.error("--rate must be above 0 and --workers at least 1")
    output = (args.output or Path.home() / "downloads" /
              f"getrawmilk_farms_{datetime.now():%Y-%m-%d}.xlsx").expanduser()

    client = Client(args.rate)
    print("Loading the listing index...", flush=True)
    index = load_index(client)

    def matches(item: dict) -> bool:
        loc = item.get("location") or {}
        return ((not args.country or (loc.get("country") or "").lower() == args.country.lower())
                and (not args.state or (loc.get("state") or "").lower() == args.state.lower())
                and not (args.farms_only and item.get("isRetail")))

    selected = [item for item in index if matches(item)][:args.limit]
    if not selected:
        print("No listings match those filters.")
        return 1

    cache = Cache(CACHE_PATH)
    details = cache.load(args.max_age_days)
    todo = [item for item in selected if item["slug"] not in details]
    print(f"{len(index):,} listings on the site; {len(selected):,} selected, "
          f"{len(selected) - len(todo):,} already cached, {len(todo):,} to fetch.", flush=True)
    failures = crawl(client, todo, args.workers, cache, details) if todo else {}

    rows = [build_row(i, details.get(i["slug"]), failures.get(i["slug"])) for i in selected]
    rows.sort(key=lambda r: tuple((r.get(k) or "").casefold()
                                  for k in ("Country", "State / Region", "City", "Name")))
    print("Writing the workbook...", flush=True)
    export(rows, output, len(index))
    print(f"Saved {len(rows):,} listings to {output}")
    missing = sum(r["Detail Page"] != "OK" for r in rows)
    if missing:
        print(f"{missing:,} have index data only (see the 'Detail Page' column); re-run to retry them.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
