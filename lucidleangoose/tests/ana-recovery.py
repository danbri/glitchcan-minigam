"""Exercise the GitHub continuation and hold rules without training a policy."""
import json
import runpy
import tempfile
import unittest
from unittest.mock import patch
from pathlib import Path

api = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'scripts/ana-recovery.py'))


class Recovery(unittest.TestCase):
    def test_transfer_and_stop(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            parent = api['checked'](json.loads(api['LIVE'].read_text()))
            child = parent.copy()
            child[14] = -0.2
            elite = dict(name='seed-4', loss=2, weights=parent, held=2, series={})
            (root/'carry.json').write_text(json.dumps(dict(cycle=2, elite=elite)))
            (root/'ranking.json').write_text(json.dumps([dict(name='seed-1', loss=5, weights=child, held=2)]))
            api['save_state'](root, False, ['grip'])
            state = json.loads((root/'state.json').read_text())
            self.assertEqual(state['cycle'], 3)
            self.assertEqual(state['parents'], [parent, child])
            self.assertIsNone(state['passed_weights'])
            api['start'](root/'state.json', 3, root)
            self.assertEqual(json.loads((root/'start.json').read_text()), child)
            api['save_state'](root, True, [])
            self.assertEqual(json.loads((root/'state.json').read_text())['passed_weights'], child)
            with self.assertRaises(AssertionError):
                api['start'](root/'state.json', 1, root)

    def test_interrupted_lift_precedes_speed(self):
        row = dict(seed=2326108206, rim=.71, junk=0, responses=65, retained=1, fall=0)
        def check(**kw):
            rows = [dict(row, **kw), dict(row, seed=2734720206, **kw)]
            return api['interruption'](dict(split='interruption', rows=rows))
        self.assertEqual(check(), 2)
        self.assertFalse(check(retained=0))
        self.assertFalse(check(responses=0))
        self.assertFalse(check(fall=1))
        self.assertLess(api['rank'](dict(held=2, loss=7, name='a')),
                        api['rank'](dict(held=1, loss=3, name='b')))

    def test_swapped_holds(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            for name, holds in [('live', [1, 0]), ('test', [0, 1])]:
                (root/name).mkdir()
                rows = [dict(seed=i, rim=.67, junk=1, retained=h) for i, h in enumerate(holds)]
                (root/name/'grip.json').write_text(json.dumps(dict(rows=rows)))
            self.assertEqual(api['lost_holds'](root/'live', root/'test'), ['lost hold 0'])

    def test_touch_search_changes_only_last_gain(self):
        base = api['checked'](json.loads(api['LIVE'].read_text()))
        base[20] = .5
        def measure(cmd, *, env, stdout, **kwargs):
            weights = json.loads(Path(env['REACT_POLICY']).read_text())
            self.assertEqual(weights[:20], base[:20])
            self.assertIn('interruption', cmd)
            held = weights[20] == .35
            rows = [dict(seed=i, rim=.71, junk=0, responses=30, fall=0, retained=held,
                         longestSec=4 if held else 7, oddDigits=0, wrist45=0, accRms=4)
                    for i in (2326108206, 2734720206)]
            json.dump(dict(rows=rows, split='interruption'), stdout)
        with tempfile.TemporaryDirectory() as temp, patch('subprocess.run', side_effect=measure):
            root = Path(temp)
            (root/'policy.json').write_text(json.dumps(base))
            api['fit_touch'](root)
            self.assertEqual(json.loads((root/'policy.json').read_text()), base[:20]+[.35])
            self.assertEqual(len(list((root/'touch').glob('trial-*.json'))), 5)
            self.assertEqual(api['interruption'](json.loads((root/'interruption.json').read_text())), 2)

    def test_older_weights_have_no_contact_gain(self):
        live = json.loads(api['LIVE'].read_text())
        for length in (12, 18, 20):
            weights = api['checked'](live + [0.] * (length-12))
            self.assertEqual(len(weights), 21)
            self.assertEqual(weights[20], 0.)

    def test_switching_skills_cannot_hide_a_loss_in_chair(self):
        b = dict(hits=[8, 4, 7, 8], fast=12, bend=16, falls=0, masked=0)
        cost = api['exercise_penalty']
        self.assertEqual(cost(b, b), 0)
        self.assertGreater(cost(b, dict(b, hits=[8, 7, 4, 8], fast=15)), 0)
        self.assertGreater(cost(b, dict(b, masked=1)), 0)

    def test_smooth_average_cannot_hide_a_spike(self):
        b = dict(repeat_ms=245, switch_ms=220, repeat_cm=15, switch_cm=25,
                 wrist_deg=17, misses=0, peak_accel_3d=7.5, rms_accel_3d=1.4)
        cost = api['series_penalty']
        self.assertEqual(cost(b, b), 0)
        self.assertGreater(cost(b, dict(b, peak_accel_3d=8.7, rms_accel_3d=1.1)), 0)
        self.assertGreater(cost(b, dict(b, repeat_ms=256)), 0)
        self.assertGreater(cost(b, None), 0)

    def test_speed_alone_cannot_pass(self):
        live = dict(repeat_ms=340, switch_ms=230, carry_cm=18, repeat_cm=11,
                    switch_cm=25, misses=0, falls=0, masked_motion=0, wrist_deg=17,
                    single_wrist_deg=17, accel_rms=1, single_hits=42, single_fast=21,
                    grips=6, lifts=2, retained_3s=1, mean_longest_grip_s=1.5)
        good = dict(live, repeat_ms=250, carry_cm=7)
        self.assertFalse(api['review'](live, good))
        for key, value in dict(repeat_ms=251, switch_cm=22, accel_rms=1.2,
                               wrist_deg=18, masked_motion=1, misses=1, falls=1,
                               grips=5, retained_3s=0, mean_longest_grip_s=1).items():
            self.assertTrue(api['review'](live, dict(good, **{key: value})), key)


if __name__ == '__main__':
    unittest.main()
