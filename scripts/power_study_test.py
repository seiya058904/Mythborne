"""Deterministic statistical checks for the study fitting and holdout accounting."""
import importlib.util
from pathlib import Path
import unittest

import numpy as np

SPEC = importlib.util.spec_from_file_location("power_fit", Path(__file__).with_name("power-study-fit.py"))
fit = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(fit)
SEAT_SPEC = importlib.util.spec_from_file_location("power_seat", Path(__file__).with_name("power-study-seat.py"))
seat = importlib.util.module_from_spec(SEAT_SPEC)
SEAT_SPEC.loader.exec_module(seat)


class PowerStudyTest(unittest.TestCase):
    def make_pair(self):
        rng = np.random.default_rng(223)
        schedule = [("endless-49", float(d), i) for i, d in enumerate(np.linspace(-1, 1, 800))]
        return {"group": "random:test", "center": 0, "schedule": schedule,
                "builds": [{}, {}],
                "features": [{"offset": strength, "f": {"intercept": 1}} for strength in (-.24, .31)],
                "results": [[(int(r < fit.expit(8 * (strength - d))), 10) for (_, d, _), r
                             in zip(schedule, rng.random(len(schedule)), strict=True)] for strength in (-.24, .31)]}

    def test_estimate_and_ranking(self):
        row = self.make_pair()
        model = fit.fit([row], 10)
        self.assertAlmostEqual(model["slope"], 8, delta=1.2)
        stats, builds, pairs = fit.trial_metrics([row], model)
        self.assertEqual(stats["battles"], 1600)
        self.assertEqual(stats["pairedSigns"], 1)
        self.assertEqual(stats["decisiveSigns"], 1)
        self.assertGreater(stats["stable"], 0)
        self.assertGreater(pairs[0]["observed"], .45)
        self.assertAlmostEqual(builds[1]["observed"][0], .31, delta=.06)

    def test_censored_schedule_has_no_finite_point_estimate(self):
        row = self.make_pair()
        row["results"][0] = [(0, 5)] * len(row["schedule"])
        model = {"slope": 8., "templates": [0.] * fit.TEMPLATES}
        self.assertIsNone(fit.thresholds(row, 0, model))

    def test_peak_calibration_and_validation_use_disjoint_battle_inputs(self):
        row = self.make_pair()
        calibration, hold = seat.seed_split(row)
        self.assertEqual(len(calibration), len(hold))
        self.assertFalse(set(calibration) & set(hold))
        self.assertEqual(seat.score(0), 60000)
        model = {"slope": 8., "templates": [0.] * fit.TEMPLATES}
        for split in (calibration, hold):
            self.assertAlmostEqual(seat.arm_fit(row, split, model)["lift"], .55, delta=.12)


if __name__ == "__main__":
    unittest.main()
