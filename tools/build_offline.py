"""Build the standalone local edition from the same source files as the hosted app."""
import argparse
import base64
import json
import mimetypes
from pathlib import Path
import re

root = Path(__file__).resolve().parents[1] / "dist"
cli = argparse.ArgumentParser()
cli.add_argument("output", type=Path, help="Destination standalone HTML file")
output = cli.parse_args().output
assets = {}
for folder in ("assets", "data", "vendor"):
    for f in sorted((root / folder).iterdir()):
        if folder == "vendor" and f.suffix != ".mjs":
            continue
        mime = "text/javascript" if f.suffix == ".mjs" else mimetypes.guess_type(f.name)[0] or "application/octet-stream"
        assets[f.relative_to(root).as_posix()] = "data:" + mime + ";base64," + base64.b64encode(f.read_bytes()).decode()
html = (root / "index.html").read_text()
html = html.replace('href="assets/mark.svg"', 'href="' + assets["assets/mark.svg"] + '"')
css = (root / "style.css").read_text()
html = html.replace('<link rel="stylesheet" href="style.css">', "<style>" + css + "</style>")
html = html.replace('<div id="app">', '<script>globalThis.SpecAutoAssets=' + json.dumps(assets, ensure_ascii=False) + ';</script><div id="app">')
def inline(match):
    script = (root / match.group(1)).read_text()
    return "<script>" + re.sub(r"</script", r"<\\/script", script, flags=re.I) + "</script>"
html = re.sub(r'<script src="([^"]+)"></script>', inline, html)
licenses = "\n\n".join(f.name + "\n" + f.read_text() for f in sorted((root/"vendor").glob("*LICENSE*")))
html = html.replace("</body>", '<script type="text/plain" id="third-party-licenses">' + licenses + '</script></body>')
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(html)
print(f"{output.name}: {output.stat().st_size:,} bytes")
