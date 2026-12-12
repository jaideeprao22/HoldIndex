"""Reads a transactions CSV (date, type, fund, amount, to_fund) and gathers the NAVs it needs."""
from cli_anything.holdindex.core import backend


def read_csv(path):
    with open(path, "r", encoding="utf-8-sig") as f:
        text = f.read()
    return backend.run("parseCSV", text)


def gather(rows):
    """Fetch every scheme the rows mention. Returns (rows keyed by code, navs, names, as_of)."""
    codes = []
    for r in rows:
        for k in ("fund", "toFund"):
            c = str(r.get(k) or "").strip()
            if c and c not in codes:
                codes.append(c)
    navs, names, latest = {}, {}, None
    for c in codes:
        f = backend.fund(c)
        navs[c], names[c] = f["series"], f["name"]
        ends = [backend.run("iso", backend.run("parseDate", f["series"][i][0])) for i in (0, -1)]
        last = max(ends)  # newest date in the record, whichever order the source uses
        latest = last if latest is None or last < latest else latest
    return rows, navs, names, latest
