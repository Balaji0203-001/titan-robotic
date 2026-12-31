"""Generate an ignored Studio search index from three local V1.1 PDFs."""
import json
import subprocess
import sys
from pathlib import Path

if len(sys.argv) != 4:
    raise SystemExit("Usage: python tools/index_rules.py rulebook.pdf redline.pdf appendix.pdf")
pages = []
for path, (label, start, end) in zip(sys.argv[1:], [
    ("Rulebook", 1, 31), ("Redline changes", 2, 3), ("Appendix", 1, 10)
]):
    text = subprocess.check_output(["pdftotext", "-layout", str(Path(path).resolve()), "-"], text=True)
    parts = text.rstrip("\f").split("\f")
    if len(parts) < end:
        raise SystemExit(f"Check the file for {label}, expected at least {end} pages")
    for n in range(start, end + 1):
        pages.append([f"{label} · p. {n}", parts[n - 1].strip()])
out = Path(__file__).resolve().parents[1] / "studio/src/rules.local.json"
out.write_text(json.dumps(pages), encoding="utf-8")
