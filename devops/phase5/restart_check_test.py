import copy
import datetime
import importlib.util
import pathlib
import tempfile
import json
import unittest

spec = importlib.util.spec_from_file_location('phase5_restart', pathlib.Path(__file__).with_name('restart-check.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class RestartChecks(unittest.TestCase):
    def test_missing_after_deadline_is_expiry_not_a_persistence_pass(self):
        now = datetime.datetime(2026, 12, 22, tzinfo=datetime.timezone.utc)
        before = (now - datetime.timedelta(hours=2)).isoformat()
        result = module.probe_diagnosis(before, now, -2, '', 'synthetic-probe')
        self.assertTrue(result['testWindowElapsed'])
        self.assertIn('test must be repeated', result['assessment'])
        self.assertNotIn('synthetic-probe', str(result))

    def test_early_missing_probe_still_requires_investigation(self):
        now = datetime.datetime(2026, 12, 22, tzinfo=datetime.timezone.utc)
        result = module.probe_diagnosis((now - datetime.timedelta(minutes=5)).isoformat(), now, -2, '', 'synthetic-probe')
        self.assertFalse(result['testWindowElapsed'])
        self.assertIn('investigate', result['assessment'])

    def test_different_marker_not_excused_by_elapsed_time(self):
        now = datetime.datetime(2026, 12, 22, tzinfo=datetime.timezone.utc)
        result = module.probe_diagnosis((now - datetime.timedelta(hours=2)).isoformat(), now, 600, 'different', 'expected')
        self.assertIn('different marker', result['assessment'])

    def test_same_boot_does_not_count_as_restart(self):
        data = {'bootId': 'before', 'tables': {'User': {'rows': 4}}, 'images': {'api': 'id'}}
        with self.assertRaises(RuntimeError): module.validate_after(data, data)

    def test_new_boot_requires_unchanged_data_and_images(self):
        data = {'bootId': 'before', 'tables': {'User': {'rows': 4, 'checksum': 'example'}}, 'images': {'api': 'id'}}
        after = copy.deepcopy(data); after['bootId'] = 'after'
        module.validate_after(data, after)
        after['tables']['User']['rows'] = 0
        with self.assertRaises(RuntimeError): module.validate_after(data, after)
        after = copy.deepcopy(data); after['bootId'] = 'after'; after['images']['api'] = 'different'
        with self.assertRaises(RuntimeError): module.validate_after(data, after)

    def test_snapshot_is_read_only_and_covers_all_models(self):
        sql = module.snapshot_sql()
        self.assertEqual(len(module.TABLES), 21)
        for table in module.TABLES: self.assertIn('public."' + table + '"', sql)
        for mutation in ['DELETE ', 'TRUNCATE ', 'UPDATE ', 'INSERT ', 'DROP ']:
            self.assertNotIn(mutation, sql)

    def test_rearm_only_when_old_window_expired_and_data_unchanged(self):
        now = datetime.datetime(2026, 12, 22, tzinfo=datetime.timezone.utc)
        before = {'bootId': 'old', 'tables': {}, 'images': {}, 'redisProbe': 'synthetic',
                  'savedAt': (now - datetime.timedelta(hours=14)).isoformat()}
        current = {'bootId': 'new', 'tables': {}, 'images': {}}
        module.validate_expired_rearm(before, current, now, -2, '')
        for ttl, value in [(100, 'other'), (-1, 'other'), (0, '')]:
            with self.assertRaises(RuntimeError): module.validate_expired_rearm(before, current, now, ttl, value)
        before['probeTtlSeconds'] = 86400
        with self.assertRaises(RuntimeError): module.validate_expired_rearm(before, current, now, -2, '')

    def test_explicit_replacement_archives_original_and_normal_write_refuses(self):
        with tempfile.TemporaryDirectory() as directory:
            file = pathlib.Path(directory) / 'baseline.json'
            original = {'bootId': 'old', 'tables': {'User': 'example'}}
            module.save_baseline(file, original)
            with self.assertRaises(RuntimeError): module.save_baseline(file, {'bootId': 'new'})
            self.assertEqual(json.loads(file.read_text()), original)
            module.save_baseline(file, {'bootId': 'new'}, replace_expired=True)
            archives = list((file.parent / 'restart-history').glob('*.json'))
            self.assertEqual(len(archives), 1)
            self.assertEqual(json.loads(archives[0].read_text()), original)
            self.assertEqual(json.loads(file.read_text())['bootId'], 'new')


if __name__ == '__main__': unittest.main()
