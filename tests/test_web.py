"""Check the HTTP pipeline against independently specified IQ measurements."""

import hashlib
import csv
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from acconeer.exptool import a121
from fastapi.testclient import TestClient
import h5py
import numpy as np

from a121_vitals.viewer import RecordingStore
from a121_vitals.web import SAMPLE_PATHS, create_app
from test_recording import write_recording


class WebTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "test.h5"
        config = a121.SensorConfig(sweeps_per_frame=2, subsweeps=[
            a121.SubsweepConfig(start_point=80, num_points=3, step_length=2),
            a121.SubsweepConfig(start_point=160, num_points=2, step_length=4),
        ])
        write_recording(self.path, [(config, 5)])
        self.i = np.arange(50).reshape(5, 2, 5) - 20
        self.i[0, 0, :2] = [-32768, 32767]
        self.q = -self.i // 2
        with h5py.File(self.path, "r+") as file:
            result = file["sessions/session_0/group_0/entry_0/result"]
            data = result["frame"][:]
            data["real"], data["imag"] = self.i, self.q
            result["frame"][:] = data
            ticks_per_second = json.loads(file["server_info"][()])["ticks_per_second"]
            result["tick"][:] = np.rint(np.array([1, 1.05, 1.11, 1.2, 1.21]) * ticks_per_second)
            result["data_saturated"][:] = [False, True, False, False, False]
            result["frame_delayed"][:] = False
            result["calibration_needed"][:] = False
            result["temperature"][:] = 27
        self.store = RecordingStore()
        self.client = self.enterContext(TestClient(create_app(store=self.store)))

    def upload(self):
        response = self.client.post('/api/recordings?filename=test.h5', content=self.path.read_bytes(),
                                    headers={"Content-Type": "application/octet-stream"})
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()

    def test_exact_iq_timing_and_flags_through_http(self):
        before = hashlib.sha256(self.path.read_bytes()).digest()
        record = self.upload()
        self.assertEqual(record['source'], 'upload')
        self.assertEqual(record['summary']['sessions'][0]['streams'][0]['flag_counts']['data_saturated'], 1)
        url = f"/api/recordings/{record['id']}/frame"
        value = self.client.get(url, params={'frame_index': 1, 'sweep_index': 1, 'subsweep': 1}).json()
        self.assertEqual(value['i'], self.i[1, 1, 3:].tolist())
        self.assertEqual(value['q'], self.q[1, 1, 3:].tolist())
        np.testing.assert_allclose(value['phase'], np.arctan2(self.q[1, 1, 3:], self.i[1, 1, 3:]))
        np.testing.assert_allclose(value['amplitude'], np.hypot(self.i[1, 1, 3:], self.q[1, 1, 3:]))
        np.testing.assert_allclose(value['distance_m'], [0.4, 0.41])
        self.assertAlmostEqual(value['elapsed_s'], .05)
        self.assertTrue(value['flags']['data_saturated'])
        self.assertEqual(value['temperature_c'], 27)
        raw = self.client.get(url).json()
        self.assertEqual(raw['i'][:2], [-32768, 32767])
        self.assertEqual(hashlib.sha256(self.path.read_bytes()).digest(), before)

    def test_preview_selects_frames_without_averaging_or_inventing_times(self):
        record = self.upload()
        url = f"/api/recordings/{record['id']}/window"
        response = self.client.get(url, params={'start': 0, 'stop': 5, 'max_frames': 2, 'sweep_index': 1})
        self.assertEqual(response.status_code, 200)
        value = response.json()
        self.assertEqual(value['stride'], 3)
        self.assertEqual(value['frame_indices'], [0, 3])
        self.assertEqual(value['i'], self.i[[0, 3], 1, :3].tolist())
        self.assertEqual(value['q'], self.q[[0, 3], 1, :3].tolist())
        expected_amplitude = np.hypot(self.i[[0, 3], :, :3], self.q[[0, 3], :, :3])
        np.testing.assert_allclose(value['mean_amplitude'], expected_amplitude.mean(axis=1))
        np.testing.assert_allclose(value['amplitude'], expected_amplitude[:, 1, :])
        np.testing.assert_allclose(value['elapsed_s'], [0, .2])
        value = self.client.get(url, params={'start': 1, 'stop': 3}).json()
        self.assertEqual(value['stride'], 1)
        self.assertEqual(value['flags']['data_saturated'], [True, False])

    def test_complete_timeline_and_unsupported_breathing(self):
        stages = []
        item = self.store.add(self.path, self.path.name, progress=stages.append)
        self.assertEqual(stages, ['signals', 'heart', 'breathing'])
        response = self.client.get(f'/api/recordings/{item.id}/timeline')
        self.assertEqual(response.status_code, 200)
        timeline = response.json()
        np.testing.assert_allclose(timeline['elapsed_s'], [0, .05, .11, .2, .21])
        self.assertEqual(timeline['breathing']['reason'], 'unsupported_settings')
        self.assertEqual(timeline['breathing']['rates'], [])
        url = f'/api/recordings/{item.id}/heart'
        self.assertEqual(self.client.get(url, params={'subsweep': 1}).json()['reason'], 'too_short')
        self.assertEqual(self.client.get(url, params={'subsweep': 2}).status_code, 404)
        self.assertEqual(self.client.get(url, params={'start_s': -1}).status_code, 422)

    def test_sparse_iq_breathing_reports_short_and_invalid_timing(self):
        for times, reason in [([0], 'too_short'),
                              ([0, .05, .05, .15, .2], 'invalid_timing')]:
            with self.subTest(reason=reason):
                path = self.path.with_name(f'{reason}.h5')
                write_recording(path, [(a121.SensorConfig(sweeps_per_frame=8), len(times))])
                with h5py.File(path, 'r+') as record:
                    ticks = json.loads(record['server_info'][()])['ticks_per_second']
                    record['sessions/session_0/group_0/entry_0/result/tick'][:] = np.rint(
                        np.array(times) * ticks
                    )
                item = self.store.add(path, path.name)
                timeline = self.client.get(f'/api/recordings/{item.id}/timeline').json()
                self.assertEqual(timeline['breathing']['reason'], reason)
                self.assertEqual(timeline['breathing']['rates'], [])

    def test_incomplete_breathing_settings_allow_signal_playback(self):
        sample = self.client.get('/api/examples/demo.h5')
        for field in ('breathing_config', 'presence_config', 'ref_app_config'):
            with self.subTest(field=field):
                recording = io.BytesIO(sample.content)
                with h5py.File(recording, 'r+') as file:
                    algo = file['algo']
                    if field == 'ref_app_config':
                        del algo[field]
                    else:
                        config = json.loads(algo['ref_app_config'].asstr()[()])
                        config[field] = None
                        algo['ref_app_config'][()] = json.dumps(config)
                response = self.client.post(
                    '/api/recordings?filename=incomplete.h5', content=recording.getvalue()
                )
                self.assertEqual(response.status_code, 201, response.text)
                url = f'/api/recordings/{response.json()["id"]}'
                timeline = self.client.get(url + '/timeline').json()
                self.assertEqual(timeline['breathing']['reason'], 'invalid_settings')
                self.assertEqual(timeline['breathing']['rates'], [])
                self.assertEqual(len(timeline['elapsed_s']), 600)
                self.assertEqual(self.client.get(url + '/window?stop=1').status_code, 200)

    def test_heart_timeline_matches_all_sample_frames(self):
        sample = self.client.post('/api/examples/sample').json()
        url = f'/api/recordings/{sample["id"]}'
        times = self.client.get(url + '/timeline').json()['elapsed_s']
        data = self.client.get(url + '/heart/timeline').json()
        self.assertIsNone(data['reason'])
        for key in ('phase_bpm', 'envelope_bpm', 'bpm'):
            self.assertEqual(len(data[key]), len(times))
        for a, b, reported in zip(data['phase_bpm'], data['envelope_bpm'], data['bpm']):
            if a is not None and b is not None and abs(a-b) <= data['tolerance_bpm']:
                self.assertAlmostEqual(reported, (a+b)/2)
            else:
                self.assertIsNone(reported)
        self.assertEqual(self.client.get(url + '/heart/timeline?subsweep=99').status_code, 404)

    def test_csv_preserves_original_values_and_subsweep_offsets(self):
        record = self.upload()
        response = self.client.get(f"/api/recordings/{record['id']}/frame.csv", params={
            'subsweep': 1, 'frame_index': 4, 'sweep_index': 1,
        })
        self.assertEqual(response.status_code, 200)
        self.assertIn('attachment;', response.headers['content-disposition'])
        rows = list(csv.DictReader(io.StringIO(response.text)))
        self.assertEqual([int(row['i']) for row in rows], self.i[4, 1, 3:].tolist())
        self.assertEqual([int(row['q']) for row in rows], self.q[4, 1, 3:].tolist())
        self.assertEqual([int(row['point_in_frame']) for row in rows], [3, 4])
        self.assertEqual([int(row['point_in_subsweep']) for row in rows], [0, 1])
        self.assertAlmostEqual(float(rows[0]['tick_time_s']), 1.21)

    def test_invalid_selection_and_missing_record(self):
        record = self.upload()
        url = f"/api/recordings/{record['id']}"
        for params in [{'frame_index': -1}, {'frame_index': 5}, {'sweep_index': 2}]:
            with self.subTest(params=params):
                self.assertEqual(self.client.get(url + '/frame', params=params).status_code, 422)
        self.assertEqual(self.client.get(url + '/frame', params={'sensor': 9}).status_code, 404)
        self.assertEqual(self.client.get(url + '/window', params={'start': 3, 'stop': 2}).status_code, 422)
        self.assertEqual(self.client.get('/api/recordings/missing').status_code, 404)
        self.assertEqual(self.client.get('/api/not-a-route').status_code, 404)

    def test_invalid_empty_and_oversize_uploads_do_not_fill_cache(self):
        for content in [b'', b'not hdf5']:
            self.assertEqual(self.client.post('/api/recordings', content=content).status_code, 422)
        with patch('a121_vitals.web.MAX_UPLOAD_BYTES', 100):
            self.assertEqual(self.client.post('/api/recordings', content=b'x' * 101).status_code, 413)
        self.assertEqual(len(self.store.records), 0)

    def test_external_links_and_large_decoded_datasets_are_rejected(self):
        external = self.path.with_name('external.h5')
        with h5py.File(external, 'w') as file:
            file['outside'] = h5py.ExternalLink(str(self.path), '/')
        self.assertEqual(self.client.post('/api/recordings', content=external.read_bytes()).status_code, 422)
        expanded = self.path.with_name('expanded.h5')
        with h5py.File(expanded, 'w') as file:
            file.create_dataset('huge', shape=(100_000_000,), dtype='i2', chunks=True, compression='gzip')
        self.assertLess(expanded.stat().st_size, 10000)
        self.assertEqual(self.client.post('/api/recordings', content=expanded.read_bytes()).status_code, 413)

    def test_deletion_expiration_and_capacity(self):
        self.store.max_records = 1
        record = self.upload()
        self.assertEqual(self.client.post('/api/recordings', content=self.path.read_bytes()).status_code, 503)
        self.store.records[record['id']].last_access -= 1801
        self.assertEqual(self.client.get(f"/api/recordings/{record['id']}").status_code, 404)
        record = self.upload()
        self.assertEqual(self.client.delete(f"/api/recordings/{record['id']}").status_code, 204)
        self.assertEqual(self.client.get(f"/api/recordings/{record['id']}").status_code, 404)

    def test_extended_session_group_sensor_selection(self):
        path = self.path.with_name('extended.h5')
        config = a121.SensorConfig(sweeps_per_frame=2, start_point=200, num_points=3)
        write_recording(path, [(config, 1), (a121.SessionConfig([{1: config, 2: config}, {1: config}]), 2)])
        response = self.client.post('/api/recordings', content=path.read_bytes())
        self.assertEqual(response.status_code, 201)
        record = response.json()
        with a121.open_record(path) as source:
            for group, sensor in [(0, 2), (1, 1)]:
                expected = source.session(1).extended_stacked_results[group][sensor][1].frame[1]
                value = self.client.get(f"/api/recordings/{record['id']}/frame", params={
                    'session': 1, 'group': group, 'sensor': sensor, 'frame_index': 1, 'sweep_index': 1,
                }).json()
                self.assertEqual(value['i'], expected.real.tolist())
                self.assertEqual(value['q'], expected.imag.tolist())

    def test_synthetic_example_and_static_frontend(self):
        response = self.client.post('/api/examples/demo')
        self.assertEqual(response.status_code, 201, response.text)
        self.assertEqual(response.json()['source'], 'synthetic')
        self.assertEqual(response.json()['summary']['sessions'][0]['streams'][0]['num_frames'], 600)
        timeline = self.client.get(f"/api/recordings/{response.json()['id']}/timeline").json()
        self.assertEqual(timeline['breathing']['settings_source'], 'recording')
        self.assertEqual(timeline['breathing']['window_s'], 15.0)
        rates = timeline['breathing']['rates']
        self.assertEqual(len(rates), 600)
        self.assertIsNone(rates[0])
        self.assertAlmostEqual(rates[-1], 18, delta=1)
        sample = self.client.get('/api/examples/demo.h5')
        self.assertIn('synthetic-demo.h5', sample.headers['content-disposition'])
        imported = self.client.post('/api/recordings?filename=synthetic-demo.h5', content=sample.content)
        self.assertEqual(imported.status_code, 201, imported.text)
        imported_timeline = self.client.get(f"/api/recordings/{imported.json()['id']}/timeline").json()
        self.assertEqual(imported_timeline['breathing']['rates'], rates)
        self.assertEqual(imported_timeline['breathing']['quality_warnings'], [])

        # Exptool still processes these frames using the configured frame rate.
        marked = io.BytesIO(sample.content)
        with h5py.File(marked, 'r+') as file:
            result = file['sessions/session_0/group_0/entry_0/result']
            ticks_per_second = json.loads(file['server_info'][()])['ticks_per_second']
            result['tick'][450:] += ticks_per_second
            result['tick'][451] = result['tick'][450]
            for flag in ('data_saturated', 'frame_delayed', 'calibration_needed'):
                result[flag][450] = True
        marked_response = self.client.post('/api/recordings?filename=marked-demo.h5', content=marked.getvalue())
        self.assertEqual(marked_response.status_code, 201, marked_response.text)
        marked_timeline = self.client.get(f"/api/recordings/{marked_response.json()['id']}/timeline").json()
        self.assertEqual(marked_timeline['breathing'], {
            **imported_timeline['breathing'],
            'quality_warnings': ['invalid_timing', 'irregular_intervals', 'data_saturated',
                                 'frame_delayed', 'calibration_needed'],
        })

        directory = self.path.parent / 'web'
        directory.mkdir()
        (directory / 'index.html').write_text('<html><body>Viewer</body></html>')
        with TestClient(create_app(web_dir=directory)) as client:
            self.assertIn('Viewer', client.get('/').text)
            self.assertEqual(client.get('/api/unknown').status_code, 404)
            health = client.get('/api/health')
            self.assertEqual(health.headers['cache-control'], 'no-store')
            self.assertEqual(health.json()['playback_api'], 5)

    def test_bundled_sample_playback_without_download(self):
        self.assertEqual(self.client.get('/api/examples/sample.h5').status_code, 404)
        self.assertEqual(self.client.post('/api/examples/sample/3').status_code, 404)
        samples = {}
        for number, name, date, frame_count in [
            (1, 'noBreath 1109 data.h5', '2026-11-09', 1540),
            (2, 'breath record 1119 1322.h5', '2026-11-19', 1271),
        ]:
            with self.subTest(number=number):
                with h5py.File(SAMPLE_PATHS[number], 'r') as sample_file:
                    connection = json.loads(sample_file['client_info'][()])
                    self.assertEqual(connection['serial']['port'], 'redacted')

                response = self.client.post(f'/api/examples/sample/{number}')
                self.assertEqual(response.status_code, 201, response.text)
                sample = response.json()
                self.assertEqual(sample['name'], name)
                self.assertEqual(sample['source'], 'sample')
                self.assertTrue(sample['summary']['recorded_at'].startswith(f'{date}T'))
                samples[number] = sample['id']

                record = f"/api/recordings/{sample['id']}"
                timeline = self.client.get(f'{record}/timeline').json()
                self.assertEqual(len(timeline['elapsed_s']), frame_count)
                breathing = timeline['breathing']
                self.assertIsNone(sample['summary']['sessions'][0]['streams'][0]['configured_frame_rate_hz'])
                self.assertIsNone(breathing['reason'])
                self.assertEqual(breathing['settings_source'], 'default')
                self.assertEqual(breathing['window_s'], 20.0)
                self.assertEqual(len(breathing['rates']), frame_count)
                self.assertEqual(len(breathing['states']), frame_count)
                self.assertIsNone(breathing['rates'][0])
                self.assertTrue(any(rate is not None for rate in breathing['rates']))
                frame = self.client.get(f'{record}/window?stop=1').json()
                self.assertEqual(len(frame['phase'][0]), 40)
                self.assertEqual(len(frame['mean_amplitude'][0]), 40)

        self.assertNotEqual(samples[1], samples[2])
        for number, recording_id in samples.items():
            self.assertEqual(self.client.delete(f'/api/recordings/{recording_id}').status_code, 204)
            self.assertEqual(self.client.post(f'/api/examples/sample/{number}').json()['id'], recording_id)
        self.assertEqual(self.client.post('/api/examples/sample').json()['id'], samples[2])

    def test_api_rejects_cross_origin_browser_requests(self):
        for headers in [
            {'Origin': 'https://outside.example'},
            {'Origin': 'http://testserver:8001'},
            {'Sec-Fetch-Site': 'same-site'},
            {'Sec-Fetch-Site': 'cross-site'},
        ]:
            with self.subTest(headers=headers):
                response = self.client.post('/api/examples/sample', headers=headers)
                self.assertEqual(response.status_code, 403)
                self.assertEqual(response.headers['cache-control'], 'no-store')
        self.assertFalse(self.store.records)
        response = self.client.get('/api/health', headers={
            'Origin': 'http://testserver', 'Sec-Fetch-Site': 'same-origin',
        })
        self.assertEqual(response.status_code, 200)

    def test_local_server_rejects_untrusted_hosts(self):
        app = create_app(allowed_hosts=('localhost', '127.0.0.1', '[::1]'))
        with TestClient(app, base_url='http://localhost') as client:
            self.assertEqual(client.get('/api/health').status_code, 200)
            self.assertEqual(client.get('/api/health', headers={'Host': '[::1]:8000'}).status_code, 200)
            self.assertEqual(client.get('/api/health', headers={'Host': 'outside.example'}).status_code, 400)


if __name__ == '__main__':
    unittest.main()
