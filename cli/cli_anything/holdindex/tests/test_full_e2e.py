"""End-to-end tests against the live data sources (mfapi.in and the HoldIndex site).
Run with HOLDINDEX_E2E=1; skipped otherwise."""
import json
import os
import subprocess
import sys

import pytest

pytestmark = pytest.mark.skipif(os.environ.get("HOLDINDEX_E2E") != "1", reason="set HOLDINDEX_E2E=1 to run live tests")


def cli(*args):
    out = subprocess.run([sys.executable, "-m", "cli_anything.holdindex", "--json", *args], capture_output=True, text=True, timeout=300)
    assert out.returncode == 0, out.stdout + out.stderr
    return json.loads(out.stdout)


def test_search():
    assert any(str(h["schemeCode"]) == "122639" for h in cli("search", "Parag Parikh Flexi Cap"))


def test_crash_test_real_fund():
    r = cli("crash-test", "122639")
    assert r["summary"]["falls"] >= 1 and "Parag Parikh" in r["fund"]


def test_since_launch_regular_vs_direct():
    r = cli("since-launch", "101525", "119063")
    assert r["refCagr"] > r["fundCagr"]


def test_gap_and_lock_in():
    assert len(cli("gap")) >= 20
    assert cli("lock-in")["peersTotal"] >= 5
