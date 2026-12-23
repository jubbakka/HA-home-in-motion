"""Quick checks that need nothing but Python: JSON, syntax, translations, version, release notes."""
import ast
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "custom_components" / "home_in_motion"
errors = []


def keys(value, prefix=""):
    if isinstance(value, dict):
        return {k for name, v in value.items() for k in keys(v, f"{prefix}.{name}")}
    return {prefix}


for path in [ROOT / "hacs.json", *SRC.rglob("*.json")]:
    try:
        json.loads(path.read_text("utf-8"))
    except ValueError as err:
        errors.append(f"{path.relative_to(ROOT)}: {err}")
for path in SRC.rglob("*.py"):
    try:
        ast.parse(path.read_text("utf-8"))
    except SyntaxError as err:
        errors.append(f"{path.relative_to(ROOT)}: {err}")

if not errors:
    expected = keys(json.loads((SRC / "strings.json").read_text("utf-8")))
    for path in (SRC / "translations").glob("*.json"):
        diff = expected ^ keys(json.loads(path.read_text("utf-8")))
        if diff:
            errors.append(f"{path.name}: keys differ from strings.json: {sorted(diff)}")
    version = json.loads((SRC / "manifest.json").read_text("utf-8"))["version"]
    # A tag given as argument (v1.2.3) must match the version Home Assistant will show.
    if len(sys.argv) > 1 and sys.argv[1] != f"v{version}":
        errors.append(f"tag {sys.argv[1]} but manifest.json says {version}")
    # The release page shows this section, in both languages.
    sections = re.split(r"^## ", (ROOT / "CHANGELOG.md").read_text("utf-8"), flags=re.M)[1:]
    notes = {title.strip(): body for title, _, body in (s.partition("\n") for s in sections)}
    french, _, english = notes.get(version, "").partition("**English**")
    if not french.strip() or not english.strip():
        errors.append(f"CHANGELOG.md: write the notes of {version}, in French then under **English**")
    print("version", version)

for error in errors:
    print(f"::error::{error}")
sys.exit(bool(errors))
