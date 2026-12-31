"""Offline checks for the published portfolio. Run from the repository root."""
from html.parser import HTMLParser
from pathlib import Path
import unittest
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


class Portfolio(HTMLParser):
    def __init__(self):
        super().__init__()
        self.cards = {}
        self.current = None
        self.ids, self.filters, self.links, self.assets = set(), set(), [], []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        if tag == "article":
            self.current = a["data-slug"]
            if self.current in self.cards:
                raise ValueError("Duplicate project slug")
            self.cards[self.current] = dict(category=a["data-type"], links=[], images=[])
        if "data-filter" in a:
            self.filters.add(a["data-filter"])
        if tag == "a":
            self.links.append(a["href"])
            if self.current:
                self.cards[self.current]["links"].append(a["href"])
        if "srcset" in a:
            self.assets.extend(candidate.strip().split()[0] for candidate in a["srcset"].split(","))
        if tag == "img" or (tag == "script" and "src" in a):
            self.assets.append(a["src"])
            if tag == "img" and self.current:
                self.cards[self.current]["images"].append(a["src"])
        if tag == "link" and a.get("rel") in ("icon", "stylesheet"):
            self.assets.append(a["href"])

    def handle_endtag(self, tag):
        if tag == "article":
            self.current = None


class PortfolioTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.page = Portfolio()
        cls.page.feed((ROOT / "index.html").read_text(encoding="utf-8"))

    def test_filter_categories_and_ids(self):
        cards = self.page.cards
        self.assertEqual(set(cards), {
            "cloud-dashboard", "acp-room", "mindharbor", "ecommerce-analytics",
            "campus-dashboard", "sales-forecasting", "bike-share-analysis",
        })
        self.assertEqual(self.page.filters, {"all"} | {x["category"] for x in cards.values()})
        for href in self.page.links:
            if href.startswith("#"):
                self.assertIn(href[1:], self.page.ids)

    def test_each_project_has_preview_source_and_method(self):
        for slug, card in self.page.cards.items():
            with self.subTest(project=slug):
                repo = f"https://github.com/ovo-pwp/{slug}"
                live = {
                    "cloud-dashboard": "demos/receivables.html",
                    "acp-room": "demos/acp-room.html",
                    "mindharbor": "https://yuan2026.cc.cd/",
                }.get(slug, f"https://ovo-pwp.github.io/{slug}/")
                self.assertIn(repo, card["links"])
                self.assertIn(live, card["links"])
                self.assertIn(f"card-{slug}", self.page.ids)
                self.assertIn(f"assets/{slug}.png", card["links"])
                self.assertNotIn(f"assets/{slug}.png", card["images"])
                preview = f"assets/{slug}-preview.webp"
                self.assertIn(preview, card["images"])
                self.assertLess((ROOT / preview).stat().st_size, (ROOT / f"assets/{slug}.png").stat().st_size)
                self.assertTrue(any(link.startswith(repo + "/blob/") for link in card["links"]))

    def test_assets_and_links(self):
        for link in self.page.assets + self.page.links + ["assets/social.jpg", "assets/preview.jpg"]:
            url = urlsplit(link)
            if url.netloc:
                self.assertEqual(url.scheme, "https")
            elif url.path:
                path = (ROOT / url.path).resolve()
                self.assertTrue(path.is_relative_to(ROOT))
                self.assertTrue(path.is_file() and path.stat().st_size > 0, link)

    def test_mobile_gallery_and_responsive_art(self):
        card = self.page.cards["mindharbor"]
        for name in ["bloom-calendar.png", "garden-sprout.png", "garden-sounds.png"]:
            self.assertIn("assets/" + name, card["images"])
            self.assertIn("assets/" + name, card["links"])
        for name in ["desk-small.webp", "desk-medium.webp", "desk.webp", "harbor-art-small.webp"]:
            self.assertIn("assets/" + name, self.page.assets)
        self.assertLess((ROOT / "assets/desk-small.webp").stat().st_size, 100_000)
        self.assertLess((ROOT / "assets/harbor-art-small.webp").stat().st_size, 100_000)

    def test_demos_are_standalone(self):
        for filename, repo in [("receivables", "cloud-dashboard"), ("acp-room", "acp-room")]:
            demo = Portfolio()
            html = (ROOT / "demos" / (filename + ".html")).read_text(encoding="utf-8")
            demo.feed(html)
            self.assertIn("../#projects", demo.links)
            self.assertIn(f"#card-{repo}", html)
            self.assertIn("https://github.com/ovo-pwp/" + repo, demo.links)
            self.assertTrue(all(url.startswith("data:") for url in demo.assets))
            for operation in ["fetch(", "WebSocket(", "XMLHttpRequest", "localStorage.", "sessionStorage."]:
                self.assertNotIn(operation, html)

    def test_public_portfolio_address(self):
        source = (ROOT / "index.html").read_text(encoding="utf-8")
        site = "https://0012.cc.cd/"
        self.assertIn(f'<link rel="canonical" href="{site}">', source)
        self.assertIn(f'<meta property="og:url" content="{site}">', source)
        self.assertIn(f'<meta property="og:image" content="{site}assets/social.jpg">', source)
        self.assertFalse((ROOT / "CNAME").exists(), "Keep GitHub Pages as the independent fallback")
