"""Fit and audit the fixed opponent-v1 scale. Writes suggestions, never game files."""
import argparse
import csv
import json
import math
import zlib
from collections import defaultdict
from pathlib import Path

import numpy as np
from scipy.optimize import brentq, minimize
from scipy.special import expit
from scipy.sparse import csr_matrix
from scipy.stats import spearmanr, t

SCALE = 100_000
TARGET = .05
TEMPLATES = 32


def read_run(path, allow_partial=False):
    with path.open(encoding="utf-8") as f:
        header = json.loads(next(f))
        records = [json.loads(line) for line in f if line.strip()]
    records.sort(key=lambda r: r["index"])
    indices = [r["index"] for r in records]
    if len(set(indices)) != len(indices) or any(i < 0 or i >= header["jobs"] for i in indices):
        raise ValueError("Repeated or invalid simulation index")
    if len(records) != header["jobs"] and not allow_partial:
        raise ValueError(f"Incomplete run: {len(records)} / {header['jobs']}")
    if header["scaleVersion"] != "opponent-v1":
        raise ValueError("Incompatible opponent scale")
    return header, [r["row"] for r in records]


def template(stage):
    return (int(stage.split("-")[-1]) - 49) % TEMPLATES


def penalty(key):
    if key.startswith("pair:"):
        return 12
    if key.startswith(("rear:", "column:", "relicCombo:", "relicEnabled:")):
        return 4
    if key.startswith(("growth:", "awake:", "relicTraining:")):
        return 3
    if key.startswith(("hero:", "relic:", "scroll:", "bond:", "enemy:")):
        return 1
    return .2


def fit(records, ridge):
    specs = sorted({k for r in records for v in r["features"] for k in v["f"]})
    index = {k: i for i, k in enumerate(specs)}
    ii, jj, values, offsets, wins, build_rows, enemy_rows = [], [], [], [], [], [], []
    build_count = 0
    for r in records:
        for variant, v in enumerate(r["features"]):
            features = [(index[k], val) for k, val in v["f"].items()]
            ii.extend([build_count] * len(features))
            jj.extend(k for k, _ in features)
            values.extend(val for _, val in features)
            for (stage, difficulty, _), (win, _rounds) in zip(r["schedule"], r["results"][variant], strict=True):
                build_rows.append(build_count)
                enemy_rows.append(template(stage))
                offsets.append(v["offset"] - difficulty)
                wins.append(win)
            build_count += 1
    x = csr_matrix((values, (ii, jj)), shape=(build_count, len(specs)))
    offsets = np.array(offsets)
    y = np.array(wins)
    build_rows = np.array(build_rows)
    enemy_rows = np.array(enemy_rows)
    regularization = np.array([ridge * penalty(k) for k in specs])
    regularization[index["intercept"]] = 0
    counts = np.bincount(build_rows, minlength=build_count)
    scales = 1 / np.sqrt(np.r_[np.maximum(1., x.power(2).T @ counts + regularization),
                              np.bincount(enemy_rows, minlength=TEMPLATES) + ridge, (offsets ** 2).sum()])

    def objective(normalized):
        theta = normalized * scales
        coef, enemies, slope = theta[:-TEMPLATES-1], theta[-TEMPLATES-1:-1], theta[-1]
        z = (x @ coef)[build_rows] + enemies[enemy_rows] + slope * offsets
        residual = expit(z) - y
        loss = (np.logaddexp(0, z) - y * z).sum() + .5 * (np.dot(regularization, coef * coef) + ridge * np.dot(enemies, enemies))
        gradient = x.T @ np.bincount(build_rows, residual, minlength=build_count) + regularization * coef
        full_gradient = np.r_[gradient, np.bincount(enemy_rows, residual, minlength=TEMPLATES) + ridge * enemies,
                              (residual * offsets).sum()]
        return loss, full_gradient * scales

    result = minimize(objective, np.r_[np.zeros(len(specs) + TEMPLATES), 6. / scales[-1]], jac=True, method="L-BFGS-B",
                      bounds=[(None, None)] * (len(specs) + TEMPLATES) + [(1. / scales[-1], 40. / scales[-1])],
                      options={"maxiter": 2500, "ftol": 1e-8, "gtol": 1e-5})
    if not result.success:
        raise RuntimeError(result.message)
    fitted = result.x * scales
    slope = float(fitted[-1])
    coef = dict(zip(specs, map(float, fitted[:-TEMPLATES-1] / slope), strict=True))
    # Relic XP covaries with roster growth in the general schedule. Do not
    # infer a penalty from these weakly identified level terms. A flat index
    # preserves the tested slot effect while treating an unmeasured gain as zero.
    if "relicTraining" in coef:
        coef["relicTraining"] = max(0., coef["relicTraining"])
        for key in coef:
            if key.startswith("relicTraining:"):
                coef[key] = max(-coef["relicTraining"], coef[key])
    offsets_by_template = list(map(float, fitted[-TEMPLATES-1:-1] / slope))
    # Quick/focused fits with no bridge use the first wheel as the baseline.
    seen_templates = set(enemy_rows)
    mean = sum(offsets_by_template[i] for i in seen_templates) / len(seen_templates)
    coef["intercept"] += mean
    return {"scale": SCALE, "slope": slope, "coef": coef,
            "templates": [x - mean if i in seen_templates else offsets_by_template[i % 16] - mean
                          for i, x in enumerate(offsets_by_template)], "ridge": ridge}


def anchor_key(config):
    if (config.get("heroLevel", 50) != 50 or config.get("awakenedMode", "all") != "all"
            or config.get("treasureLevel", 20) != 20 or config.get("customHeroLevels")
            or config.get("disabledBond") or not all(config["formation"])
            or len(config["formation"]) != 6 or len(config["treasures"]) != 4 or len(config["scrolls"]) != 4):
        return None
    return "|".join([",".join(config["formation"]), ",".join(sorted(config["treasures"])),
                     ",".join(sorted(config["scrolls"]))])


def predict(v, model, config=None):
    if config and model.get("anchors"):
        key = anchor_key(config)
        if key in model["anchors"]:
            return model["anchors"][key]
    return v["offset"] + sum(model["coef"].get(k, 0) * value for k, value in v["f"].items())


def thresholds(row, variant, model):
    """Single-build likelihood using a pooled slope and only that build's actual outcomes."""
    slope = model["slope"]
    adjustments = np.array([model["templates"][template(s)] - d for s, d, _ in row["schedule"]])
    y = np.array([w for w, _ in row["results"][variant]])
    hits, n = y.sum(), len(y)
    if hits == 0 or hits == n:
        return None
    low = -10.0
    high = 10.0
    center = brentq(lambda x: expit(slope * (x + adjustments)).sum() - hits, low, high)

    def loss(x):
        z = slope * (x + adjustments)
        return (np.logaddexp(0, z) - y * z).sum()

    def profile(x):
        return loss(x) - loss(center) - 1.920729410347

    return center, brentq(profile, low, center), brentq(profile, center, high)


def trial_metrics(records, model):
    wins, p, early, rounds = [], [], [], []
    builds, pairs = [], []
    by_band = defaultdict(list)
    by_family = defaultdict(list)
    for row in records:
        comparison = []
        for i, features in enumerate(row["features"]):
            rating = predict(features, model, row["builds"][i])
            estimate = thresholds(row, i, model)
            matchup = []
            for (stage, difficulty, _), (win, turns) in zip(row["schedule"], row["results"][i], strict=True):
                wins.append(win)
                early.append(win and turns <= 20)
                rounds.append(turns)
                probability = float(expit(model["slope"] *
                                    (rating + model["templates"][template(stage)] - difficulty)))
                p.append(probability)
                by_band[round((difficulty - row["center"]) * 100)].append((win, probability, turns))
                by_family[template(stage)].append((win, probability))
                matchup.append(win)
            comparison.append((rating, estimate, matchup))
            record = {"group": row["group"], "variant": i, "config": row["builds"][i],
                      "prediction": rating, "observed": estimate, "wins": sum(matchup), "n": len(matchup),
                      "meanRounds": float(np.mean([t for _, t in row["results"][i]]))}
            builds.append(record)
        if len(comparison) == 2:
            a, b = comparison
            differences = np.asarray(b[2]) - np.asarray(a[2])
            positive, negative = int((differences > 0).sum()), int((differences < 0).sum())
            pairs.append({"group": row["group"], "prediction": b[0] - a[0], "winsDelta": positive - negative,
                          "discordant": positive + negative,
                          "observed": b[1][0] - a[1][0] if a[1] and b[1] else None})
    y, prob = np.array(wins), np.array(p)
    usable = [b for b in builds if b["observed"] is not None]
    error = [abs(math.expm1(b["prediction"] - b["observed"][0])) for b in usable]
    stable = [b for b in usable if b["observed"][0] - b["observed"][1] <= -math.log1p(-TARGET)
              and b["observed"][2] - b["observed"][0] <= math.log1p(TARGET)]
    stable_error = [abs(math.expm1(b["prediction"] - b["observed"][0])) for b in stable]
    ranked = [p for p in pairs if p["winsDelta"]]
    decisive = [p for p in ranked if abs(p["winsDelta"]) >= 1.96 * math.sqrt(p["discordant"])]
    sign_accuracy = lambda seq: float(np.mean([p["prediction"] * p["winsDelta"] > 0 for p in seq])) if seq else None
    rho = float(spearmanr([b["prediction"] for b in usable], [b["observed"][0] for b in usable]).statistic) if len(usable) > 1 else None
    stats = {"battles": len(y), "builds": len(builds), "estimable": len(usable), "stable": len(stable),
             "stableWithin5": sum(e <= TARGET for e in stable_error),
             "within5": sum(e <= TARGET for e in error), "medianAbsError": float(np.median(error)) if error else None,
             "p90AbsError": float(np.quantile(error, .90)) if error else None, "spearman": rho,
             "brier": float(np.mean((prob - y) ** 2)), "winRate": float(np.mean(y)),
             "winsBy20Rate": float(np.mean(early)), "winsPer100Rounds": float(100 * y.sum() / sum(rounds)),
             "pairedSigns": sign_accuracy(ranked), "rankedPairs": len(ranked),
             "decisiveSigns": sign_accuracy(decisive), "decisivePairs": len(decisive),
             "difficulty": {k: {"n": len(v), "win": float(np.mean([a for a, _, _ in v])),
                                "predicted": float(np.mean([p for _, p, _ in v])),
                                "winsPer100Rounds": 100 * sum(w for w, _, _ in v) / sum(r for _, _, r in v)}
                            for k, v in sorted(by_band.items())},
             "opponentFamilies": {k: {"n": len(v), "win": float(np.mean([w for w, _ in v])),
                                      "predicted": float(np.mean([p for _, p in v]))}
                                  for k, v in sorted(by_family.items())}}
    return stats, builds, pairs


def contribution_tables(records, model, names):
    groups = defaultdict(list)
    for row in records:
        if row["group"].split(":")[0] in {"hero", "relic", "scroll", "bond"}:
            groups[row["group"]].append(row)
    result = []
    for subject, rows in sorted(groups.items()):
        kind, ident = subject.split(":")
        for split in ("all", "hold"):
            sample = [r for r in rows if split == "all" or r["split"] == split]
            if not sample:
                continue
            common = []
            equivalent = []
            forecasts = []
            for r in sample:
                wins = [[w for w, _ in seq] for seq in r["results"]]
                common.append(np.mean(np.asarray(wins[1]) - np.asarray(wins[0])))
                a, b = (thresholds(r, j, model) for j in (0, 1))
                if a and b:
                    equivalent.append(b[0] - a[0])
                    forecasts.append(predict(r["features"][1], model) - predict(r["features"][0], model))
            def ci(xs):
                if len(xs) < 2:
                    return None, None
                radius = t.ppf(.975, len(xs) - 1) * np.std(xs, ddof=1) / np.sqrt(len(xs))
                return np.mean(xs) - radius, np.mean(xs) + radius
            lo, hi = ci(equivalent)
            result.append({"kind": kind, "id": ident, "name": names[ident], "split": split, "contexts": len(sample),
                           "pairedBattles": sum(len(r["schedule"]) for r in sample),
                           "winRateDelta": float(np.mean(common)), "strengthContexts": len(equivalent),
                           "strengthDelta": math.expm1(np.mean(equivalent)) if equivalent else None,
                           "strengthLow95": math.expm1(lo) if lo is not None else None,
                           "strengthHigh95": math.expm1(hi) if hi is not None else None,
                           "predictedDelta": math.expm1(np.mean(forecasts)) if forecasts else None})
    return result


def write_csv(path, entries):
    if not entries:
        return
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, entries[0].keys())
        writer.writeheader()
        writer.writerows(entries)


def emit_candidate(model, out):
    # Keep runtime data separate from validation provenance and opponent-family offsets.
    display = {"scale": model["scale"], "coef": model["coef"], "anchors": model.get("anchors", {}),
               "anchorResiduals": model.get("anchorResiduals", {})}
    display["coef"] = {k: round(v, 9) for k, v in display["coef"].items()}
    out.write_text(
        "// Generated by scripts/power-study-fit.py. See docs/power-study.md.\n"
        f"// {model['scaleVersion']} · study {model['source']}\n"
        "export const POWER_MODEL: { scale: number; coef: Readonly<Record<string, number>>; "
        "anchors: Readonly<Record<string, number>>; anchorResiduals: Readonly<Record<string, number>> } = "
        + json.dumps(display, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8")


def field_anchors(rows, model, fresh=None):
    """Use disjoint seeds within each opponent×difficulty stratum."""
    target = dict(model, anchors={}, anchorResiduals={})
    confirmation = []
    fresh_by_group = {r["group"]: r for r in fresh} if fresh else {}
    if fresh and len(fresh_by_group) != len(rows):
        raise ValueError("Anchor confirmation must cover the same groups")
    for row in rows:
        if row["split"] != "hold" or not row["group"].startswith("field:") or not row.get("precise"):
            raise ValueError("Anchor calibration requires a dedicated --field --precise run")
        if fresh:
            other = fresh_by_group[row["group"]]
            old_seeds = {x[2] for x in row["schedule"]}
            if (row["builds"] != other["builds"] or
                    [x[:2] for x in row["schedule"]] != [x[:2] for x in other["schedule"]] or
                    any(x[2] in old_seeds for x in other["schedule"])):
                raise ValueError("Use identical field builds and difficulties with independent seeds")
            learning = row
            confirmation.append(other)
        else:
            strata = defaultdict(list)
            for i, (stage, difficulty, seed) in enumerate(row["schedule"]):
                strata[stage, difficulty].append((seed, i))
            calibration = sorted(i for cases in strata.values() for _, i in sorted(cases)[::2])
            selected = set(calibration)
            holdout = [i for i in range(len(row["schedule"])) if i not in selected]
            def subset(indices):
                return dict(row, schedule=[row["schedule"][i] for i in indices],
                            results=[[r[i] for i in indices] for r in row["results"]])
            learning = subset(calibration)
            confirmation.append(subset(holdout))
        for i, config in enumerate(row["builds"]):
            key = anchor_key(config)
            estimate = thresholds(learning, i, model)
            if not key or not estimate or key in target["anchors"]:
                raise ValueError(f"Unsupported or unmeasurable anchor: {row['group']} / {i}")
            target["anchors"][key] = round(estimate[0], 9)
            target["anchorResiduals"][key] = round(estimate[0] - predict(learning["features"][i], model), 9)
    return target, confirmation


def write_report(path, summary, controlled, names):
    def pct(value):
        return "—" if value is None else f"{100 * value:.1f}%"

    stats = summary["holdout"]
    lines = ["# 实战战力自动评估", "",
             f"固定标尺 `{summary['study']['scaleVersion']}`。"
             f"完成 {summary['observedBattles']:,} 场计分战斗及 {summary['pilotBattles']:,} 场定位战斗。",
             f"模拟指纹 `{summary['study']['fingerprint']}`。最长 {summary['longest']} 轮。", ""]
    if stats:
        lines.extend(["## 独立验证", "",
                      f"- {summary['holdGroups']} 组，{stats['builds']} 套构筑，{stats['battles']:,} 场。"
                      f"其中 {stats['estimable']} 套能估等效强度，中位绝对误差 {pct(stats['medianAbsError'])}，"
                      f"九成分位误差 {pct(stats['p90AbsError'])}。",
                      f"- {stats['stable']} 套的参考强度区间两侧均在 ±5% 内，"
                      f"其中 {stats['stableWithin5']} 套预测偏差在 ±5% 内。",
                      f"- {stats['rankedPairs']} 组有胜场差的配对，方向命中 {pct(stats['pairedSigns'])}。"
                      f"{stats['decisivePairs']} 组达到配对差异筛选阈值，方向命中 {pct(stats['decisiveSigns'])}。",
                      "", "| 相对定位强度 | 场数 | 实测胜率 | 预测胜率 | 每百轮胜场 |",
                      "|---:|---:|---:|---:|---:|"])
        for step, row in stats["difficulty"].items():
            lines.append(f"| {step / 100:+.2f} | {row['n']} | {pct(row['win'])} | {pct(row['predicted'])} | {row['winsPer100Rounds']:.2f} |")
        lines.append("")
    titles = {"hero": "逐将", "relic": "逐宝", "scroll": "逐卷", "bond": "逐羁绊"}
    for kind, title in titles.items():
        rows = [c for c in controlled if c["kind"] == kind]
        if not rows:
            continue
        lines.extend([f"## {title}受控边际贡献", "",
                      "胜率差单位为百分点。等效差按不同构筑的对数强度差求平均。",
                      "全部配对和留出配对分别列示。阈值落在赛程之外的组合只参与胜率差统计。", "",
                      "| 对象 | 样本 | 构筑 | 配对场次 | 胜率差 | 等效差 | 95% 区间 |",
                      "|---|---|---:|---:|---:|---:|---:|"])
        for row in rows:
            split = "全部" if row["split"] == "all" else "留出"
            win = 100 * row["winRateDelta"]
            ci = "—" if row["strengthLow95"] is None else f"{pct(row['strengthLow95'])} 至 {pct(row['strengthHigh95'])}"
            lines.append(f"| {row['name']} | {split} | {row['contexts']} | {row['pairedBattles']} | {win:+.1f} | {pct(row['strengthDelta'])} | {ci} |")
        lines.append("")
    if summary["native"]:
        lines.extend(["## 原生无尽赛程", "", "| 构筑 | 站位 | 预估战力 | 胜场 | 每百轮胜场 |", "|---|---|---:|---:|---:|"])
        for row in summary["native"]:
            ident = row["group"].split(":", 1)[-1]
            lines.append(f"| {names.get(ident,ident)} | {'原阵' if row['variant']==0 else '前后排对调'} | "
                         f"{row['prediction']:,} | {row['wins']}/{row['n']} | {row['winsPer100Rounds']:.2f} |")
        lines.append("")
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("run", type=Path)
    args.add_argument("--out", type=Path, required=True)
    args.add_argument("--model", type=Path, help="Use an existing model to score a focused or comparative run")
    args.add_argument("--compare", type=Path, help="Old run from the same schedules, produced by --replay")
    args.add_argument("--legacy-scores", type=Path, help="Reference scores from power-study-ratings.mjs")
    args.add_argument("--bridge", type=Path, help="Training builds sampled against the second benchmark wheel")
    args.add_argument("--extra-train", type=Path, help="Independent elite construction training examples")
    args.add_argument("--calibrate-field", action="store_true", help="Fit exact max-investment anchors and validate on disjoint seeds")
    args.add_argument("--confirm-field", type=Path, help="Use a complete fresh-seed replay as field confirmation")
    args.add_argument("--preview-partial", action="store_true", help="Investigate an incomplete run, never write a candidate")
    args = args.parse_args()
    header, rows = read_run(args.run, args.preview_partial)
    out = args.out
    out.mkdir(exist_ok=True, parents=True)
    train = [r for r in rows if r["split"] == "train"]
    hold = [r for r in rows if r["split"] == "hold"]
    bridge = []
    if args.bridge:
        bridge_header, bridge = read_run(args.bridge)
        train_origins = {(r["group"], r["seed"]) for r in train}
        if any((r["group"].removeprefix("bridge:"), r["seed"]) not in train_origins for r in bridge):
            raise ValueError("Bridge builds must belong to the original training split")
        train.extend(bridge)
    extra = []
    if args.extra_train:
        extra_header, extra = read_run(args.extra_train)
        if any(r["split"] != "train" or not r["group"].startswith("elite:") for r in extra):
            raise ValueError("Extra training expects elite construction runs")
        train.extend(extra)
    if args.model:
        model = json.loads(args.model.read_text(encoding="utf-8"))
    else:
        if not train or not hold or header.get("focus"):
            raise ValueError("Provide --model for a focused run, or produce a full train/hold run")
        # Select regularization using only complete training groups. Freeze it before holdout evaluation.
        tune_group = lambda r: zlib.crc32(r["group"].removeprefix("bridge:").encode()) % 5 == 0
        pilot = [r for r in train if not tune_group(r)]
        tune = [r for r in train if tune_group(r)]
        candidates = [(ridge, fit(pilot, ridge)) for ridge in [2, 8, 24]]
        ridge = min(candidates, key=lambda item: trial_metrics(tune, item[1])[0]["brier"])[0]
        model = fit(train, ridge)
        model["source"] = header["fingerprint"]
        if bridge:
            model["bridgeSource"] = bridge_header["fingerprint"]
        if extra:
            model["eliteSource"] = extra_header["fingerprint"]
        model["scaleVersion"] = header["scaleVersion"]
        if not args.preview_partial and header["mode"] != "quick":
            (out / "candidate.json").write_text(json.dumps(model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            emit_candidate(model, out / "powerCoefficients.ts")
    unanchored = None
    if args.calibrate_field:
        if not args.model or args.preview_partial or len(hold) != len(rows):
            raise ValueError("Use --model and a complete dedicated field run to fit anchors")
        unanchored = dict(model, anchors={})
        fresh = None
        if args.confirm_field:
            confirmation_header, fresh = read_run(args.confirm_field)
            if confirmation_header.get("replaySource") != header["fingerprint"]:
                raise ValueError("Confirmation must replay this exact field manifest")
        model, hold = field_anchors(hold, unanchored, fresh)
        model["fieldSource"] = header["fingerprint"]
        (out / "candidate.json").write_text(json.dumps(model, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        emit_candidate(model, out / "powerCoefficients.ts")
    stats, builds, pairs = trial_metrics(hold, model) if hold else ({}, [], [])
    all_outcomes = [run for r in rows for seq in r["results"] for run in seq]
    summary = {"study": header, "trainingGroups": len(train), "holdGroups": len(hold),
               "observedBattles": len(all_outcomes), "pilotBattles": sum(len(r["probes"]) for r in rows),
               "longest": max(turns for _, turns in all_outcomes), "modelSlope": model["slope"],
               "holdout": stats, "preview": args.preview_partial}
    if unanchored is not None:
        summary["unanchoredHoldout"] = trial_metrics(hold, unanchored)[0]
        summary["anchorCalibrationBattles"] = len(all_outcomes) if args.confirm_field else len(all_outcomes) - stats["battles"]
        if args.confirm_field:
            summary["fieldConfirmation"] = confirmation_header["fingerprint"]
    if bridge:
        summary["bridge"] = {"fingerprint": bridge_header["fingerprint"], "groups": len(bridge),
                             "battles": sum(len(seq) for row in bridge for seq in row["results"])}
    if extra:
        summary["elite"] = {"fingerprint": extra_header["fingerprint"], "groups": len(extra),
                            "battles": sum(len(seq) for row in extra for seq in row["results"])}
    summary["native"] = [{"group": r["group"], "variant": i, "n": len(r["schedule"]),
                           "wins": sum(w for w, _ in seq), "winsPer100Rounds": 100 * sum(w for w, _ in seq) / sum(t for _, t in seq),
                           "prediction": round(SCALE * math.exp(predict(r["features"][i], model, r["builds"][i])))}
                          for r in rows if r.get("native") for i, seq in enumerate(r["results"])]
    summary["nativeBands"] = []
    for row in (r for r in rows if r.get("native")):
        for i, seq in enumerate(row["results"]):
            for lo, hi in [(180, 260), (260, 360), (360, 500)]:
                band = [(w, t) for (stage, _, _), (w, t) in zip(row["schedule"], seq, strict=True)
                        if lo <= int(stage.split("-")[-1]) < hi]
                if band:
                    summary["nativeBands"].append({"group": row["group"], "variant": i,
                                                   "floorLow": lo, "floorHigh": hi - 1, "n": len(band),
                                                   "wins": sum(w for w, _ in band),
                                                   "winsPer100Rounds": 100 * sum(w for w, _ in band) / sum(t for _, t in band)})
    write_csv(out / "native-bands.csv", summary["nativeBands"])
    if hold:
        summary["holdoutByInvestment"] = {}
        for tag, selected in {
            "early": [r for r in hold if r["builds"][0].get("heroLevel", 50) <= 12],
            "mid": [r for r in hold if 12 < r["builds"][0].get("heroLevel", 50) < 50],
            "max": [r for r in hold if r["builds"][0].get("heroLevel", 50) == 50],
            "random": [r for r in hold if r["group"].startswith("random:")],
            "swaps": [r for r in hold if r["group"].startswith(("hero:", "relic:", "scroll:", "bond:"))],
        }.items():
            if selected:
                value, _, _ = trial_metrics(selected, model)
                summary["holdoutByInvestment"][tag] = {k: v for k, v in value.items() if k not in {"difficulty", "opponentFamilies"}}
        summary["stableTarget"] = {
            "target": TARGET, "observedCount": stats["stable"],
            "pass": bool(stats["stable"] and stats["stableWithin5"] == stats["stable"]),
        }
    if args.legacy_scores:
        old = json.loads(args.legacy_scores.read_text(encoding="utf-8"))
        old = {r["group"] + "/" + str(r["seed"]): r["legacy"] for r in old["groups"]}
        train_x, train_y = [], []
        for row in train:
            if row["group"].startswith(("bridge:", "elite:")):
                continue
            for i, previous in enumerate(old[row["group"] + "/" + str(row["seed"])]):
                ref = thresholds(row, i, model)
                if ref and previous > 0:
                    train_x.append(math.log(previous))
                    train_y.append(ref[0])
        if train_x:
            scale, shift = np.polyfit(train_x, train_y, 1)
            old_predictions = []
            for row in hold:
                legacy = old[row["group"] + "/" + str(row["seed"])]
                for i, score in enumerate(legacy):
                    ref = thresholds(row, i, model)
                    if ref and score > 0:
                        old_predictions.append((scale * math.log(score) + shift, ref[0]))
            signs = []
            for row, pair in zip((r for r in hold if len(r["results"]) == 2), pairs, strict=True):
                a, b = old[row["group"] + "/" + str(row["seed"])]
                if pair["winsDelta"]:
                    signs.append((b - a) * pair["winsDelta"] > 0)
            if old_predictions:
                error = [abs(math.expm1(p - y)) for p, y in old_predictions]
                summary["legacyHoldout"] = {"medianAbsError": float(np.median(error)),
                                           "p90AbsError": float(np.quantile(error, .9)),
                                           "spearman": float(spearmanr(*zip(*old_predictions)).statistic),
                                           "pairedSigns": float(np.mean(signs)) if signs else None}
    if args.compare:
        old_header, old = read_run(args.compare)
        old_by_key = {(r["group"], r["seed"]): r for r in old}
        comparison = []
        for row in rows:
            before = old_by_key.get((row["group"], row["seed"]))
            if not before or before["schedule"] != row["schedule"] or before["builds"] != row["builds"]:
                raise ValueError("Comparison requires exact replay of builds and schedule")
            for i, (orig, now) in enumerate(zip(before["results"], row["results"], strict=True)):
                reverse = np.asarray([w for w, _ in now]) - np.asarray([w for w, _ in orig])
                a, b = (thresholds(r, i, model) for r in (before, row)) if not row.get("native") else (None, None)
                comparison.append({"group": row["group"], "variant": i, "battles": len(reverse),
                                   "gained": int((reverse > 0).sum()), "lost": int((reverse < 0).sum()),
                                   "strengthDelta": math.expm1(b[0] - a[0]) if a and b else None})
        write_csv(out / "version-comparison.csv", comparison)
        summary["baseline"] = old_header["fingerprint"]
    (out / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    write_csv(out / "holdout-builds.csv", [{**b, "equivalentPower": round(SCALE * math.exp(b["prediction"])),
              "config": json.dumps(b["config"], ensure_ascii=False, sort_keys=True)} for b in builds])
    write_csv(out / "holdout-pairs.csv", pairs)
    controlled = contribution_tables(rows, model, header["names"])
    write_csv(out / "controlled.csv", controlled)
    write_report(out / "report.md", summary, controlled, header["names"])
    print(json.dumps({k: v for k, v in summary.items() if k not in {"study", "native", "nativeBands"}}, ensure_ascii=False))


if __name__ == "__main__":
    main()
