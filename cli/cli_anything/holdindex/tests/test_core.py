"""Offline tests: the bundled engine, the CSV reader and every command, with prices from the built-in sample."""
import json
import os

import pytest
from click.testing import CliRunner

from cli_anything.holdindex import holdindex_cli as C
from cli_anything.holdindex.core import backend

HERE = os.path.dirname(os.path.abspath(__file__))
PKG = os.path.dirname(HERE)
REPO = os.path.abspath(os.path.join(PKG, "..", "..", ".."))
S = backend.sample()
FUNDS = {"A": (S["fundA"], S["navs"][S["fundA"]]), "B": (S["fundB"], S["navs"][S["fundB"]])}


@pytest.fixture(autouse=True)
def offline(monkeypatch):
    def fake_fund(code):
        name, series = FUNDS[str(code)]
        return {"code": code, "name": name, "series": series}
    monkeypatch.setattr(backend, "fund", fake_fund)
    cats = os.path.join(REPO, "data", "categories.json")
    if os.path.exists(cats):
        monkeypatch.setenv("HOLDINDEX_CATEGORIES", cats)


def run(*args):
    r = CliRunner().invoke(C.cli, ["--json", *args], obj={})
    assert r.exit_code == 0, r.output
    return json.loads(r.output)


def test_bundled_engine_matches_repo():
    for name in ("engine.js", "sample.js"):
        root = os.path.join(REPO, name)
        if os.path.exists(root):
            assert open(root, "rb").read() == open(os.path.join(PKG, "engine", name), "rb").read(), name + " copy is out of date"


def test_sample_report():
    r = run("sample")
    assert 0 < r["holdIndex"] < 100 and r["bill"] < 0 and r["totals"]["pricedDecisions"] == 3
    assert "series" not in r


def test_csv_analyse_and_exit_today(tmp_path):
    p = tmp_path / "h.csv"
    p.write_text("date,type,fund,amount,to_fund\n2019-01-10,BUY,A,100000,\n2020-03-25,SWITCH,A,50000,B\n2024-06-10,BUY,A,20000,\n")
    r = run("analyse", str(p))
    assert r["totals"]["pricedDecisions"] == 1 and r["decisions"]
    e = run("exit-today", str(p))
    assert e["total"]["value"] > 0 and all(len(f["hurdles"]) == 3 for f in e["funds"])


@pytest.mark.parametrize("cmd", [["crash-test", "A"], ["odds", "A"], ["mirror", "A"], ["tactics", "A"], ["scare", "A"],
                                 ["since-launch", "A", "B"], ["lump-vs-stp", "A"], ["sip-dates", "A"], ["fd-line", "A"],
                                 ["rebalance", "A", "B"], ["chase", "A", "B"]])
def test_fund_commands(cmd):
    assert run(*cmd)


def test_crash_numbers_match_engine():
    r = run("crash-test", "A")
    direct = backend.run("crashTest", FUNDS["A"][1], {"fallPct": 15})
    assert r["summary"] == direct["summary"]


def test_sebi_commands():
    if not os.environ.get("HOLDINDEX_CATEGORIES"):
        pytest.skip("categories.json not available offline")
    g = run("gap")
    assert any(x["category"] == "Large Cap" for x in g)
    assert run("lock-in")["peersTotal"] >= 5
    assert run("gap-timeline", "Mid Cap")["points"]


def test_errors_are_json():
    r = CliRunner().invoke(C.cli, ["--json", "chase", "A"], obj={})
    assert r.exit_code == 1 and "error" in json.loads(r.output)


def test_human_output():
    r = CliRunner().invoke(C.cli, ["sample"], obj={})
    assert r.exit_code == 0 and "Hold Index" in r.output and "not investment advice" in r.output
