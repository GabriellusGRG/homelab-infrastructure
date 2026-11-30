"""Regression checks for the synthetic examples and fixture references."""

import importlib.util
import json
from pathlib import Path
import re
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


def imported(name, path):
    spec = importlib.util.spec_from_file_location(name, ROOT / path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


sampler = imported("sampler", "examples/sampler/sampler.py")
port = imported("reconcile", "examples/port-sync/reconcile.py")


class SamplerTests(unittest.TestCase):
    def test_fresh_stale_expired_and_recovered_zero(self):
        with tempfile.TemporaryDirectory() as directory:
            file = Path(directory) / "sample.json"
            self.assertEqual(sampler.observe(file, 250), ("missing", None))
            sample = {"schema": 1, "host": "atlas", "time": 100, "queue": 0}
            sampler.write_sample(file, sample)
            self.assertEqual(sampler.observe(file, 159), ("fresh", 0))
            self.assertEqual(sampler.observe(file, 160), ("stale", 0))
            self.assertEqual(sampler.observe(file, 220), ("expired", None))
            sampler.write_sample(file, {**sample, "time": 221})
            self.assertEqual(sampler.observe(file, 222), ("fresh", 0))
            self.assertEqual(file.stat().st_mode & 0o777, 0o600)

    def test_invalid_write_retains_previous_sample(self):
        with tempfile.TemporaryDirectory() as directory:
            file = Path(directory) / "sample.json"
            sample = {"schema": 1, "host": "boreal", "time": 100, "queue": 9}
            sampler.write_sample(file, sample)
            with self.assertRaises(ValueError):
                sampler.write_sample(file, {**sample, "queue": -1})
            self.assertEqual(sampler.observe(file, 109), ("fresh", 9))
            self.assertEqual(list(file.parent.iterdir()), [file])

    def test_missing_and_malformed_fields(self):
        with tempfile.TemporaryDirectory() as directory:
            file = Path(directory) / "sample.json"
            file.write_text("!")
            self.assertEqual(sampler.observe(file, 20), ("missing", None))
            sampler.write_sample(file, {"schema": 1, "host": "boreal", "time": 20, "queue": None})
            self.assertEqual(sampler.observe(file, 24), ("missing", None))
            self.assertEqual(sampler.observe(file, 10), ("missing", None))
            file.write_bytes(b" " * 2000)
            self.assertEqual(sampler.observe(file, 20), ("missing", None))


class PortMockTests(unittest.TestCase):
    def setUp(self):
        self.settings = {"restricted_path": True, "port": 41000, "mode": "locked"}
        self.writes = []

    def write(self, desired):
        self.writes.append(desired)
        self.settings["port"] = desired

    def test_update_and_noop_preserve_other_settings(self):
        self.assertEqual(port.reconcile(lambda: 42000, self.settings.copy, self.write), "updated")
        self.assertEqual(port.reconcile(lambda: 42000, self.settings.copy, self.write), "already aligned")
        self.assertEqual(self.writes, [42000])
        self.assertEqual(self.settings["mode"], "locked")

    def test_invalid_or_unavailable_data_never_writes(self):
        for invalid in (True, "42000", 0, 65536, None):
            with self.assertRaises(ValueError):
                port.reconcile(lambda: invalid, self.settings.copy, self.write)
        with self.assertRaises(TimeoutError):
            def broken():
                raise TimeoutError("synthetic timeout")
            port.reconcile(lambda: 42000, broken, self.write)
        with self.assertRaises(ValueError):
            port.reconcile(lambda: 42000, lambda: {"restricted_path": False, "port": 41000}, self.write)
        self.assertEqual(self.writes, [])

    def test_readback_must_match_scoped_change(self):
        with self.assertRaises(ValueError):
            port.reconcile(lambda: 42000, self.settings.copy, lambda _: None)


class PortfolioTests(unittest.TestCase):
    def test_fixture_references_and_all_scenarios(self):
        fixture = json.loads((ROOT / "demo/fixtures/control-center.json").read_text())
        self.assertEqual([s["id"] for s in fixture["scenarios"]], ["normal", "degraded", "stale", "missing", "recovery"])
        hosts = {h["id"] for h in fixture["hosts"]}
        services = {s["id"] for s in fixture["services"]}
        containers = {c["id"] for c in fixture["containers"]}
        self.assertEqual(len(hosts), 2)
        for item in fixture["services"] + fixture["containers"]:
            self.assertIn(item["host"], hosts)
        for container in fixture["containers"]:
            self.assertIn(container["service"], services | {None})
        for scenario in fixture["scenarios"]:
            for section, ids in (("hosts", hosts), ("services", services), ("containers", containers)):
                self.assertLessEqual(set(scenario.get(section, {})), ids)
        self.assertEqual(fixture["scenarios"][-1]["services"]["worker"]["value"], 0)

    def test_local_markdown_destinations(self):
        for doc in ROOT.rglob("*.md"):
            if ".git" in doc.relative_to(ROOT).parts:
                continue
            for raw in re.findall(r"\]\(([^()\s]+)\)", doc.read_text()):
                target = raw.split("#", 1)[0]
                if not target or "://" in target:
                    continue
                resolved = (doc.parent / target).resolve()
                self.assertTrue(resolved.is_relative_to(ROOT) and resolved.exists(),
                                f"Invalid relative link in {doc.relative_to(ROOT)}: {target}")
