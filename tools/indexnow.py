#!/usr/bin/env python3
"""Tell Bing (which ChatGPT search and Copilot use), Yandex, Seznam and Naver that pages changed.

Uses IndexNow (https://www.indexnow.org). The key is public on purpose: it is the
<key>.txt file in the repository root, which proves the site is ours.
Sends every URL in sitemap.xml. Run by the GitHub Action after the site is rebuilt.
"""
import glob
import json
import os
import re
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://aarnavk.co.in"

keys = [os.path.basename(f)[:-4] for f in glob.glob(os.path.join(ROOT, "*.txt"))
        if re.fullmatch(r"[0-9a-f]{32}", os.path.basename(f)[:-4])]
if not keys:
    raise SystemExit("No IndexNow key file found")
key = keys[0]
urls = re.findall(r"<loc>([^<]+)</loc>", open(os.path.join(ROOT, "sitemap.xml"), encoding="utf-8").read())
body = json.dumps({"host": SITE.split("//")[1], "key": key, "keyLocation": "%s/%s.txt" % (SITE, key), "urlList": urls}).encode()
req = urllib.request.Request("https://api.indexnow.org/indexnow", data=body,
                             headers={"Content-Type": "application/json; charset=utf-8"})
try:
    with urllib.request.urlopen(req, timeout=30) as r:
        print("IndexNow:", r.status, "for", len(urls), "URLs")
except Exception as err:  # never fail the build over this
    print("IndexNow not accepted (will retry next change):", err)
