"""Render a max-awakened roster from existing ratings and holdout predictions."""
import argparse
import ast
import csv
import json
import math
import sys
from collections import defaultdict
from pathlib import Path


def make_table(ratings, holdout):
    roster = sorted((r for r in ratings["catalogue"] if r["kind"] == "deity"
                     and r["level"] == 50 and r["awakened"]), key=lambda r: -r["equivalent"])
    old_rank = {r["id"]: rank for rank, r in enumerate(sorted(roster, key=lambda r: -r["legacy"]), 1)}
    pairs = defaultdict(list)
    for row in holdout:
        config = json.loads(row["config"])
        if (row["group"].startswith("hero:") and config.get("heroLevel") == 50
                and config.get("awakenedMode") == "all" and row["observed"]):
            pairs[row["group"].split(":")[1]].append(row)
    lines = ["| 巅峰排名 | 神将 | 旧排名 | 旧显示战力 | 最新显示战力 | 实战等效战力 | 留出估值偏差 |",
             "|---:|---|---:|---:|---:|---:|---:|"]
    for rank, row in enumerate(roster, 1):
        tests = pairs[row["id"]]
        bias = "—"
        if len(tests) == 2:
            a, b = sorted(tests, key=lambda r: int(r["variant"]))
            measured = ast.literal_eval(b["observed"])[0] - ast.literal_eval(a["observed"])[0]
            predicted = float(b["prediction"]) - float(a["prediction"])
            bias = f"{math.expm1(predicted-measured):+.1%}"
        lines.append(f"| {rank} | {row['name']} | {old_rank[row['id']]} | {row['legacy']:,} | "
                     f"{row['live']:,} | {row['equivalent']:,} | {bias} |")
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ratings", type=Path)
    parser.add_argument("holdout", type=Path)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    ratings = json.loads(args.ratings.read_text(encoding="utf-8"))
    with args.holdout.open(encoding="utf-8-sig", newline="") as file:
        table = make_table(ratings, csv.DictReader(file))
    if args.out:
        args.out.write_text(table, encoding="utf-8")
    else:
        sys.stdout.reconfigure(encoding="utf-8")
        print(table, end="")
