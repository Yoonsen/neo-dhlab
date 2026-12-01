#!/usr/bin/env python3
"""Build a Roaring corpusToken from a long list of URNs and/or dhlabids.

The /corpus endpoint rejects request bodies above a few MB (HTTP 413), so a list of
~200 000 URNs is sent in chunks; the chunk tokens are then unioned server-side with
an `or` of `token` nodes. The result is written as JSON that Neo-DHLAB can load in
«Definer korpus…» (upload the file, or paste the token).

Usage:
    python3 urns_to_token.py urns.txt [more.csv ...] [-o corpus.token.json] [--label NAME]

Input: any text/CSV file. Every «URN:NBN:…» is picked up; lines that are only digits
are read as dhlabids. Standard library only.
"""
import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request

DEFAULT_BASE = "https://api.nb.no/dhlab/imag/ft_bok"
CHUNK = 25000
UNION_GROUP = 8
URN_RE = re.compile(r"URN:NBN:[^\s,;\"']+", re.IGNORECASE)


def post(base, path, body):
    req = urllib.request.Request(
        base.rstrip("/") + path,
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"{path}: HTTP {e.code} {e.read()[:300].decode(errors='replace')}")


def read_ids(paths):
    urns, ids = {}, {}
    for p in paths:
        with open(p, encoding="utf-8-sig", errors="replace") as f:
            for line in f:
                found = URN_RE.findall(line)
                for u in found:
                    urns[u] = None
                if not found and line.strip().isdigit():
                    ids[int(line.strip())] = None
    return list(urns), list(ids)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("files", nargs="+")
    ap.add_argument("-o", "--out", help="output file (default: <first file>.token.json)")
    ap.add_argument("--label", help="corpus name shown in the app")
    ap.add_argument("--base", default=os.environ.get("DHLAB_BASE", DEFAULT_BASE))
    ap.add_argument("--chunk", type=int, default=CHUNK)
    a = ap.parse_args()

    urns, ids = read_ids(a.files)
    if not urns and not ids:
        sys.exit("No URNs or dhlabids found.")
    print(f"Read {len(urns):,} URNs and {len(ids):,} dhlabids", file=sys.stderr)

    chunks = [{"urns": urns[i:i + a.chunk]} for i in range(0, len(urns), a.chunk)]
    chunks += [{"dhlabids": ids[i:i + a.chunk]} for i in range(0, len(ids), a.chunk)]

    t0 = time.time()
    tokens, unknown, sample = [], 0, []
    for n, chunk in enumerate(chunks, 1):
        d = post(a.base, "/corpus", chunk)
        tokens.append(d["corpusToken"])
        unknown += d.get("unknownUrns", 0)
        sample += d.get("unknownUrnsSample", [])
        print(f"  chunk {n}/{len(chunks)}: {d['size']:,} books, {d.get('unknownUrns', 0):,} unknown", file=sys.stderr)

    # Union in small groups so no single request body grows too large.
    result = {"corpusToken": tokens[0], "size": d["size"]}
    while len(tokens) > 1:
        nxt = []
        for i in range(0, len(tokens), UNION_GROUP):
            result = post(a.base, "/corpus", {"query": {"or": [{"token": t} for t in tokens[i:i + UNION_GROUP]]}})
            nxt.append(result["corpusToken"])
        tokens = nxt

    stem = os.path.splitext(os.path.basename(a.files[0]))[0]
    out = a.out or os.path.splitext(a.files[0])[0] + ".token.json"
    payload = {
        "label": a.label or stem,
        "size": result["size"],
        "corpusToken": result["corpusToken"],
        "unknownUrns": unknown,
        "unknownUrnsSample": sample[:50],
    }
    with open(out, "w") as f:
        json.dump(payload, f)
    print(
        f"{result['size']:,} books, {unknown:,} URNs not in the collection, "
        f"token {len(result['corpusToken']):,} chars, {time.time() - t0:.1f} s → {out}",
        file=sys.stderr,
    )


if __name__ == "__main__":
    main()
