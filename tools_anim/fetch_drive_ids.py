import json
import re
import urllib.request
from pathlib import Path

url = "https://drive.google.com/drive/folders/17uAaUlc3nmnT4OnVq6Z6SQIpS3Ywmi6p?usp=sharing"
html = urllib.request.urlopen(url, timeout=30).read().decode("utf-8", "ignore")

mapping = {}
for m in re.finditer(r'aria-label="([A-Za-z0-9]+_Stage[1234]\.png)[^"]*"[^>]*>.*?data-id="([A-Za-z0-9_-]{25,45})"', html):
    name, fid = m.group(1), m.group(2)
    mapping[name] = fid

out = Path(__file__).resolve().parent / "drive_ids.json"
out.write_text(json.dumps(dict(sorted(mapping.items())), indent=2), encoding="utf-8")
print(f"Extracted {len(mapping)} files. Sample:", list(sorted(mapping.items()))[:6])
