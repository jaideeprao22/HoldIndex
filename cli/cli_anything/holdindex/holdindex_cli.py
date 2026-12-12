"""cli-anything-holdindex: HoldIndex for AI agents and the terminal.

India's first open-source index that prices every mutual fund investor decision against simply holding.
MIT License. Copyright (c) 2026 Dr. Jaideep Rao M.  https://holdindex.jaideeprao.com
Past prices only; this describes what happened and is not investment advice.
"""
import json
import sys

import click

from cli_anything.holdindex import __version__
from cli_anything.holdindex.core import backend, portfolio
from cli_anything.holdindex.core.backend import HoldIndexError

HEAVY = ("series", "path")


def _slim(obj, full):
    if full:
        return obj
    if isinstance(obj, dict):
        return {k: _slim(v, full) for k, v in obj.items() if k not in HEAVY}
    if isinstance(obj, list):
        return [_slim(v, full) for v in obj]
    return obj


def pct(v, d=1):
    return "–" if v is None else ("%+." + str(d) + "f%%") % (v * 100)


def inr(v):
    if v is None:
        return "–"
    s = "-" if v < 0 else ""
    v = abs(round(v))
    t = str(v)
    if len(t) > 3:
        head, tail = t[:-3], t[-3:]
        parts = []
        while len(head) > 2:
            parts.insert(0, head[-2:])
            head = head[:-2]
        if head:
            parts.insert(0, head)
        t = ",".join(parts) + "," + tail
    return s + "Rs " + t


def emit(ctx, data, lines):
    if ctx.obj["json"]:
        click.echo(json.dumps(_slim(data, ctx.obj["full"]), indent=2, default=str))
    else:
        for line in lines:
            click.echo(line)
        click.echo("\nHoldIndex " + __version__ + " · MIT License · past prices only, not investment advice")


def guard(fn):
    def wrapper(*a, **k):
        ctx = click.get_current_context()
        try:
            return fn(*a, **k)
        except HoldIndexError as e:
            if ctx.obj and ctx.obj.get("json"):
                click.echo(json.dumps({"error": str(e)}))
            else:
                click.echo("Error: " + str(e), err=True)
            sys.exit(1)
    wrapper.__name__ = fn.__name__
    wrapper.__doc__ = fn.__doc__
    return wrapper


@click.group()
@click.option("--json", "as_json", is_flag=True, help="Print machine-readable JSON (for agents).")
@click.option("--full", is_flag=True, help="With --json, keep the long day-by-day series.")
@click.version_option(__version__, prog_name="cli-anything-holdindex")
@click.pass_context
def cli(ctx, as_json, full):
    """HoldIndex: price mutual fund decisions against simply holding (India, MIT License)."""
    ctx.ensure_object(dict)
    ctx.obj.update(json=as_json, full=full)


# ---------------------------------------------------------------- lookup
@cli.command()
@click.argument("query")
@click.pass_context
@guard
def search(ctx, query):
    """Find a fund's scheme code by name."""
    hits = backend.search(query)[:25]
    emit(ctx, hits, ["%-8s %s" % (h["schemeCode"], h["schemeName"]) for h in hits] or ["No funds found."])


# ---------------------------------------------------------------- your own history
def _report(ctx, r, names, title):
    t = r["totals"]
    nm = lambda c: (names or {}).get(c, c)
    lines = [title,
             "Hold Index: %.1f  (100 = same as simply holding)" % r["holdIndex"],
             "Your money now: %s   If simply held: %s   Bill: %s" % (inr(t["value"]), inr(t["holdValue"]), inr(r["bill"])),
             "Yearly return: yours %s, simply held %s" % (pct(t.get("xirr")), pct(t.get("holdXirr"))),
             "Decisions priced: %d   Moves a year: %.2f" % (t.get("pricedDecisions", 0), t.get("movesPerYear", 0)),
             "", "Decisions (cost or gain against holding):"]
    for d in r.get("decisions", []):
        if d.get("priced"):
            lines.append("  %s  %-14s %-28s %s" % (backend.run("iso", d["t"]), d.get("label", d.get("kind")), nm(d.get("fund"))[:28], inr(d.get("diff"))))
    for w in r.get("warnings") or []:
        lines.append("Note: " + (w if isinstance(w, str) else json.dumps(w)))
    return lines


@cli.command()
@click.argument("csv_path", type=click.Path(exists=True, dir_okay=False))
@click.option("--as-of", help="Value on this date (YYYY-MM-DD). Default: latest common NAV date.")
@click.pass_context
@guard
def analyse(ctx, csv_path, as_of):
    """Price every sale, switch and stopped SIP in a transactions CSV.

    CSV columns: date, type (SIP/BUY/SELL/SWITCH), fund (scheme code), amount, to_fund.
    """
    rows, navs, names, latest = portfolio.gather(portfolio.read_csv(csv_path))
    r = backend.run("analyse", rows, navs, as_of or latest)
    r["names"] = names
    emit(ctx, r, _report(ctx, r, names, "HoldIndex report to " + r["asOf"]))


@cli.command("sample")
@click.pass_context
@guard
def sample_cmd(ctx):
    """Run the full report on the built-in sample investor (invented prices)."""
    S = backend.sample()
    r = backend.run("analyse", S["txns"], S["navs"], S["asOf"])
    emit(ctx, r, _report(ctx, r, None, "Sample investor (invented data) to " + r["asOf"]))


@cli.command("exit-today")
@click.argument("csv_path", type=click.Path(exists=True, dir_okay=False))
@click.pass_context
@guard
def exit_today(ctx, csv_path):
    """Tax and exit load if each holding were sold today, and the switch hurdle."""
    rows, navs, names, latest = portfolio.gather(portfolio.read_csv(csv_path))
    r = backend.run("exitToday", rows, navs, latest)
    lines = ["Cost of acting today (%s)" % r["asOf"], "Held %s · tax %s · exit load %s" % (inr(r["total"]["value"]), inr(r["total"]["tax"]), inr(r["total"]["load"]))]
    for f in r["funds"]:
        h = " / ".join("–" if x["extraPct"] is None else "%.2f%%" % max(x["extraPct"], 0) for x in f["hurdles"])
        lines.append("  %-40s value %s cost %.2f%%  extra yearly return needed 1/3/5y: %s" % (names.get(f["fund"], f["fund"])[:40], inr(f["value"]), f["costPct"], h))
    emit(ctx, r, lines)


# ---------------------------------------------------------------- one fund
def _fund(code):
    f = backend.fund(code)
    return f, f["series"]


@cli.command("crash-test")
@click.argument("code")
@click.option("--fall", default=15.0, show_default=True, help="Size of fall from a peak, in %.")
@click.option("--switch-to", help="Also price switching to this scheme code at each fall.")
@click.pass_context
@guard
def crash_test(ctx, code, fall, switch_to):
    """What reacting to every past fall in a fund would have cost."""
    f, s = _fund(code)
    opts = {"fallPct": fall}
    if switch_to:
        opts["switchSeries"] = backend.fund(switch_to)["series"]
    r = backend.run("crashTest", s, opts)
    S = r["summary"]
    lines = ["%s — falls of %g%% or more: %d" % (f["name"], fall, S["falls"])]
    for a in S.get("sell") or []:
        if a.get("n"):
            lines.append("  Sold at each fall, back after %d months: Hold Index %.0f (cost money in %d of %d)" % (a["months"], a["index"], a["lost"], a["n"]))
    if S.get("sip"):
        lines.append("  SIP stopped for 12 months: Hold Index %.0f" % S["sip"]["index"])
    if S.get("switched"):
        lines.append("  Switched at each fall: Hold Index %.0f" % S["switched"]["index"])
    r["fund"] = f["name"]
    emit(ctx, r, lines)


@cli.command()
@click.argument("code")
@click.option("--years", default="1,3,5,7,10", show_default=True)
@click.pass_context
@guard
def odds(ctx, code, years):
    """Holding odds: how often holding N years lost money, from every past start date."""
    f, s = _fund(code)
    r = backend.run("holdingOdds", s, [int(y) for y in years.split(",")])
    lines = [f["name"]] + ["  %2d years: %s  loss in %s of starts · worst %s · middle %s · best %s" % (x["years"], "n=%d" % x["n"], pct(x.get("lossShare"), 0).lstrip("+"), pct(x.get("worst")), pct(x.get("median")), pct(x.get("best"))) if x["n"] else "  %2d years: record too short" % x["years"] for x in r]
    emit(ctx, {"fund": f["name"], "odds": r}, lines)


@cli.command()
@click.argument("code")
@click.pass_context
@guard
def mirror(ctx, code):
    """Before-You-Act Mirror: past days like today, and what selling then did."""
    f, s = _fund(code)
    r = backend.run("mirror", s)
    lines = ["%s — %d past days with a similar fall from peak" % (f["name"], r.get("days", 0))]
    for a in r.get("sell") or []:
        if a.get("n"):
            lines.append("  Sold, back after %d months: middle Hold Index %.0f, ahead in %s of cases" % (a["months"], a["median"], pct(a["aheadShare"], 0).lstrip("+")))
    r["fund"] = f["name"]
    emit(ctx, r, lines)


@cli.command()
@click.argument("code")
@click.pass_context
@guard
def tactics(ctx, code):
    """Tactic Lab: profit-booking, stop-loss, buy-the-dip and more against a plain SIP."""
    f, s = _fund(code)
    r = backend.run("tactics", s)
    lines = ["%s — plain Rs 10,000 SIP since %s ends at %s" % (f["name"], r["from"], inr(r["hold"]))]
    lines += ["  %-10s Hold Index %.0f  (%s)" % (x["rule"], x["index"], inr(x["diff"])) for x in r["rules"]]
    r["fund"] = f["name"]
    emit(ctx, r, lines)


@cli.command()
@click.argument("code")
@click.pass_context
@guard
def scare(ctx, code):
    """Scare Ledger: selling on India's scariest market days, priced against holding."""
    f, s = _fund(code)
    r = backend.run("scare", s)
    lines = [f["name"]]
    for e in r.get("events", []):
        if e.get("inRecord"):
            parts = ["sold, back in %sm: Hold Index %s" % (o.get("months"), "%.0f" % o["index"] if o.get("index") is not None else "–") for o in e.get("sell", [])]
            lines.append("  %s  %s  %s" % (e["date"], e["label"][:60], "  ".join(parts)))
    r["fund"] = f["name"]
    emit(ctx, r, lines)


@cli.command("since-launch")
@click.argument("code")
@click.argument("reference")
@click.pass_context
@guard
def since_launch(ctx, code, reference):
    """Launch Ledger: a fund against a reference fund over the same dates (e.g. Regular vs Direct, NFO vs index)."""
    f, s = _fund(code)
    g = backend.fund(reference)
    r = backend.run("sinceLaunch", s, g["series"])
    lines = ["%s vs %s, %s to %s" % (f["name"], g["name"], r["from"], r["asOf"]),
             "  Yearly return: %s vs %s" % (pct(r["fundCagr"]), pct(r["refCagr"])),
             "  Rs 1,00,000 lump sum: %s vs %s (%s)" % (inr(r["lump"]["fund"]), inr(r["lump"]["ref"]), inr(r["lump"]["diff"])),
             "  Rs 10,000 SIP: %s vs %s (%s)" % (inr(r["sip"]["fund"]), inr(r["sip"]["ref"]), inr(r["sip"]["diff"]))]
    r["fund"], r["reference"] = f["name"], g["name"]
    emit(ctx, r, lines)


@cli.command("lump-vs-stp")
@click.argument("code")
@click.option("--liquid", default=6.5, show_default=True, help="Yearly interest on the parked money, %.")
@click.option("--horizon", default=3, show_default=True, help="Years each start is valued after.")
@click.pass_context
@guard
def lump_vs_stp(ctx, code, liquid, horizon):
    """Lump sum or STP over 3/6/12 months, from every past start date."""
    f, s = _fund(code)
    r = backend.run("stpLab", s, {"liquidPct": liquid, "horizonMonths": 12 * horizon})
    lines = [f["name"]]
    for x in r["results"]:
        a = x["all"]
        lines.append("  STP over %2d months: lump sum ahead in %s of %d starts, middle difference %s" % (x["months"], pct(a.get("lumpAheadShare"), 0).lstrip("+"), a.get("n", 0), "%+.1f%%" % a["median"] if a.get("median") is not None else "–"))
    r["fund"] = f["name"]
    emit(ctx, r, lines)


@cli.command("sip-dates")
@click.argument("code")
@click.pass_context
@guard
def sip_dates(ctx, code):
    """SIP date lab: does the day of the month matter?"""
    f, s = _fund(code)
    r = backend.run("sipDates", s)
    lines = [f["name"], "  Best day %d, worst day %d, gap %.2f%% over the whole record; middle gap %.2f%% across %d five-year windows" % (r["bestDay"], r["worstDay"], r["fullSpreadPct"], r["medianSpreadPct"] or 0, r["windows"])]
    r["fund"] = f["name"]
    emit(ctx, r, lines)


@cli.command("fd-line")
@click.argument("code")
@click.option("--fd", default=7.0, show_default=True, help="Fixed deposit yearly rate, %.")
@click.pass_context
@guard
def fd_line(ctx, code, fd):
    """How long holding took to beat a fixed deposit from 95% of start dates."""
    f, s = _fund(code)
    r = backend.run("fdLine", s, {"fdPct": fd})
    lines = ["%s vs a %g%% FD: %s" % (f["name"], fd, ("95%% of starts beat it after %d years" % r["yearsToTarget"]) if r["yearsToTarget"] else "no period reached 95%")]
    lines += ["  %2d years: beat the FD in %s of %d starts" % (x["years"], pct(x["beatShare"], 0).lstrip("+"), x["n"]) for x in r["rows"] if x["n"]]
    r["fund"] = f["name"]
    emit(ctx, r, lines)


# ---------------------------------------------------------------- several funds
@cli.command()
@click.argument("equity")
@click.argument("debt")
@click.option("--equity-pct", default=60, show_default=True)
@click.option("--band", default=5, show_default=True, help="Drift band in percentage points.")
@click.pass_context
@guard
def rebalance(ctx, equity, debt, equity_pct, band):
    """Rebalance lab: a held equity-debt mix against yearly and band rebalancing."""
    e, d = backend.fund(equity), backend.fund(debt)
    r = backend.run("rebalanceLab", e["series"], d["series"], {"equityPct": equity_pct, "bandPct": band})
    lines = ["%s / %s at %d:%d, %s to %s" % (e["name"], d["name"], equity_pct, 100 - equity_pct, r["from"], r["asOf"])]
    for k in ("held", "yearly", "band"):
        x = r[k]
        lines.append("  %-7s value %s  yearly %s  deepest fall -%.1f%%  index %.0f  rebalances %d" % (k, inr(x["value"]), pct(x["cagr"]), x["worstFallPct"], x["index"], x["rebalances"]))
    emit(ctx, r, lines)


@cli.command()
@click.argument("codes", nargs=-1, required=True)
@click.pass_context
@guard
def chase(ctx, codes):
    """Winner-chase lab: moving every year into last year's best fund."""
    if not 2 <= len(codes) <= 6:
        raise HoldIndexError("Give two to six scheme codes.")
    fs = [backend.fund(c) for c in codes]
    r = backend.run("chaseLab", [{"name": f["name"], "series": f["series"]} for f in fs])
    w, l = r["chaseWinner"], r["chaseLoser"]
    lines = ["%s to %s across %d funds" % (r["from"], r["asOf"], len(fs)),
             "  Chasing last year's winner: %s (%s a year), place %d of %d, index vs equal hold %.0f" % (inr(w["value"]), pct(w["cagr"]), w["rank"], len(fs) + 1, w["index"]),
             "  Chasing last year's loser:  %s (%s a year)" % (inr(l["value"]), pct(l["cagr"]))]
    lines += ["  Held: %-40s %s" % (h["name"][:40], inr(h["value"])) for h in r["held"]]
    emit(ctx, r, lines)


# ---------------------------------------------------------------- India's investors (SEBI)
@cli.command()
@click.option("--category", help="Only this category (e.g. 'Mid Cap').")
@click.pass_context
@guard
def gap(ctx, category):
    """Investor gap for every SEBI fund category: investors' return minus the funds' return."""
    rows = backend.run("investorGap", backend.categories())
    if category:
        rows = [x for x in rows if x["category"].lower() == category.lower()]
    lines = ["Investor gap a year (SEBI monthly data):"]
    for x in rows:
        if x.get("enough") and x["full"].get("gap") is not None:
            lines.append("  %-28s %s  (%s to %s)" % (x["category"][:28], pct(x["full"]["gap"]), x["full"]["from"], x["full"]["to"]))
    emit(ctx, rows, lines)


@cli.command("gap-timeline")
@click.argument("category")
@click.pass_context
@guard
def gap_timeline(ctx, category):
    """One category's investor gap over each trailing 12 months."""
    r = backend.run("gapTimeline", backend.categories(), category)
    lines = [category] + ["  12m to %s: gap %s" % (p["month"], pct(p["gap"])) for p in r["points"][-24:] if p.get("gap") is not None]
    emit(ctx, r, lines)


@cli.command("lock-in")
@click.pass_context
@guard
def lock_in(ctx):
    """The lock-in experiment: ELSS (3-year lock) against open equity categories."""
    r = backend.run("lockInStudy", backend.categories())
    lines = ["ELSS investor gap %s a year vs middle of %d open categories %s; lock-in worth %s a year; %d of %d open categories did worse" % (
        pct(r["locked"]["gap"]), r["peersTotal"], pct(r["peerMedianGap"]), pct(r["lockInAdvantage"]), r["peersBelow"], r["peersTotal"])]
    emit(ctx, r, lines)


@cli.command()
@click.pass_context
@guard
def info(ctx):
    """Engine version, data sources and licence."""
    d = {"cli": __version__, "engine": backend.engine_version(), "site": backend.SITE, "nav_source": backend.MFAPI,
         "license": "MIT", "author": "Dr. Jaideep Rao M.", "doi": "10.5281/zenodo.24946244"}
    emit(ctx, d, ["%s: %s" % (k, v) for k, v in d.items()])


def main():
    cli(obj={})


if __name__ == "__main__":
    main()
