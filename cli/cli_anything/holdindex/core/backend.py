"""Runs the bundled HoldIndex engine (engine.js) through Node.js, and fetches public data."""
import json
import os
import shutil
import subprocess
import time
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BRIDGE = os.path.join(HERE, "engine", "bridge.js")
MFAPI = "https://api.mfapi.in/mf"
SITE = os.environ.get("HOLDINDEX_SITE", "https://holdindex.jaideeprao.com")
UA = {"User-Agent": "cli-anything-holdindex/0.6.0 (+https://github.com/jaideeprao22/HoldIndex)"}


class HoldIndexError(RuntimeError):
    pass


def node_path():
    p = shutil.which("node")
    if not p:
        raise HoldIndexError("Node.js 18 or newer is required (the HoldIndex engine is JavaScript). Install it from https://nodejs.org")
    return p


def run(fn, *args):
    """Call one engine function with JSON-serialisable arguments and return its result."""
    proc = subprocess.run([node_path(), BRIDGE], input=json.dumps({"fn": fn, "args": list(args)}),
                          capture_output=True, text=True, timeout=600)
    try:
        out = json.loads(proc.stdout or "null")
    except json.JSONDecodeError:
        raise HoldIndexError("Engine gave no readable answer. " + (proc.stderr or "").strip()[:400])
    if isinstance(out, dict) and "__error" in out:
        raise HoldIndexError(out["__error"])
    return out


def _get_json(url, tries=3):
    last = None
    for i in range(tries):
        u = url if i == 0 else url + ("&" if "?" in url else "?") + "r=" + str(int(time.time() * 1000))
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # network or HTTP error: retry with a fresh query string
            last = e
            time.sleep(1 + i)
    raise HoldIndexError("Could not load %s (%s)" % (url, last))


def fund(code):
    """A fund's name and full daily NAV history from mfapi.in (AMFI data), as {code, name, series}."""
    code = str(code).strip()
    j = _get_json("%s/%s" % (MFAPI, urllib.parse.quote(code)))
    data = j.get("data") or []
    if not data:
        raise HoldIndexError("No price history found for scheme code %s." % code)
    series = [[d["date"], float(d["nav"])] for d in data if d.get("nav") not in (None, "", "0", "0.0")]
    return {"code": code, "name": (j.get("meta") or {}).get("scheme_name", code), "series": series}


def search(query):
    return _get_json("%s/search?q=%s" % (MFAPI, urllib.parse.quote(query)))


def categories():
    """SEBI monthly category figures (assets and net flows) as published with HoldIndex.
    Set HOLDINDEX_CATEGORIES to a local categories.json to work offline."""
    local = os.environ.get("HOLDINDEX_CATEGORIES")
    if local:
        with open(local, "r", encoding="utf-8") as f:
            return json.load(f)
    return _get_json(SITE.rstrip("/") + "/data/categories.json")


def sample():
    return run("__sample")


def engine_version():
    return run("__version")["version"]
