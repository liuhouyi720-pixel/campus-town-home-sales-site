"""Download and optimize the Commons photos in the campus registry. Requires Pillow."""

import concurrent.futures
import io
import json
import subprocess
from pathlib import Path
from urllib.parse import urlencode, urlsplit, unquote
from urllib.request import Request, urlopen
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
API = "https://commons.wikimedia.org/w/api.php"
USER_AGENT = "CampusTownHomeSales/1.0 (https://github.com/liuhouyi720-pixel/campus-town-home-sales-site)"
manifest = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", '''
import { campusMedia } from "./src/data/campusMedia.js";
console.log(JSON.stringify([...campusMedia.values()]));
'''], cwd=ROOT))

def fetch(url):
    with urlopen(Request(url, headers={"User-Agent": USER_AGENT}), timeout=35) as response:
        assert response.status == 200, (url, response.status)
        return response.read()

titles = [unquote(urlsplit(r["photoCredit"]["source"]).path.removeprefix("/wiki/")) for r in manifest]
query = urlencode({"action":"query", "prop":"imageinfo", "iiprop":"url|size|mime|extmetadata", "iiextmetadatafilter":"Artist|LicenseShortName|LicenseUrl|AttributionRequired", "redirects":"1", "formatversion":"2", "format":"json", "titles":"|".join(titles)})
items = json.loads(fetch(API+"?"+query))["query"]["pages"]
sources = {p["title"].replace(" ", "_"): p["imageinfo"][0] for p in items}
assert len(sources) == 11

def download(record, title):
    item = sources[title]
    meta = item["extmetadata"]
    print(record["label"], meta.get("Artist"), meta.get("LicenseShortName"), item["url"], flush=True)
    assert urlsplit(item["url"]).hostname == "upload.wikimedia.org"
    assert item["mime"].startswith("image/")
    license_label = meta.get("LicenseShortName", {}).get("value", "").lower()
    assert any(key in license_label for key in ("cc by", "cc0", "public domain")), license_label
    image = ImageOps.exif_transpose(Image.open(io.BytesIO(fetch(item["url"])))).convert("RGB")
    assert min(image.size) >= 600, image.size
    image.thumbnail((1400, 1150), Image.Resampling.LANCZOS)
    path = Path(unquote(urlsplit(record["campusPhoto"]).path))
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, format="WEBP", quality=82, method=6)
    with Image.open(path) as result:
        result.verify()
    assert path.stat().st_size > 5120
    return path.name, image.size, path.stat().st_size

with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    for result in pool.map(download, manifest, titles):
        print("Verified", *result)
