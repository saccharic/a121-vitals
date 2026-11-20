"""Independent synthetic cue frequencies, window boundaries and quality gates."""

import unittest

from acconeer.exptool import a121
import numpy as np

from a121_vitals.heart import HeartTrace, prepare_heart


class HeartTests(unittest.TestCase):
    def setUp(self):
        self.t = np.arange(800)/40
        self.sub = a121.SubsweepConfig(num_points=5)

    def samples(self, envelope_hz, gains=(1, 2, 4, 2, 1)):
        # The displacement (phase) and burst repetition (amplitude) can disagree.
        phase = .6*np.sin(2*np.pi*1.2*self.t) + 3*np.sin(2*np.pi*.2*self.t)
        bursts = (1 + .7*np.cos(2*np.pi*envelope_hz*self.t)) * np.cos(2*np.pi*8*self.t)
        amplitude = np.exp(4 + .15*bursts)
        return (amplitude*np.exp(1j*phase))[:, None]*np.array(gains)

    def test_agreement_and_individual_waveforms(self):
        trace = prepare_heart(self.samples(1.2), self.t, self.sub, False)
        self.assertIsInstance(trace, HeartTrace)
        for start in (0, 5, 10):
            value = trace.window(start)
            self.assertEqual(value["state"], "accepted")
            self.assertAlmostEqual(value["bpm"], 72, delta=.6)
            self.assertEqual(value["center"], 2)
            self.assertEqual(value["neighbors"], [0,1,2,3,4])
            self.assertTrue(all(start <= t < start+10 for t in value["time_s"]))
            for key in ("raw_phase", "phase", "carrier", "envelope"):
                self.assertEqual(len(value[key]),len(value["time_s"]))
            for cue in ("phase", "envelope"):
                i = np.argmax(value[cue+"_power"])
                self.assertEqual(value["frequency_bpm"][i],value[cue+"_bpm"])
        self.assertEqual(trace.window(11)["reason"], "partial_window")

    def test_disagreement_and_clipped_neighborhood(self):
        trace = prepare_heart(self.samples(1.65, (5,2,1,1,1)), self.t, self.sub, False)
        value = trace.window(5)
        self.assertEqual(value["neighbors"], [0,1,2])
        self.assertAlmostEqual(value["phase_bpm"], 72, delta=.6)
        self.assertAlmostEqual(value["envelope_bpm"], 99, delta=.6)
        self.assertEqual(value["state"], "disagreement")
        self.assertIsNone(value["bpm"])

    def test_continuous_chirp_updates_inside_former_window_and_covers_edges(self):
        # One shared rate sweeps from 60 to 96 bpm in twenty seconds.
        cycle = 2 * np.pi * (self.t + 0.015 * self.t ** 2)
        amplitude = np.exp(4 + 0.15 * (1 + 0.7 * np.cos(cycle)) * np.cos(2*np.pi*8*self.t))
        iq = (amplitude * np.exp(1j * 0.6 * np.sin(cycle)))[:, None]
        data = prepare_heart(iq, self.t, self.sub, False).timeline()
        rates = data["bpm"]
        self.assertEqual(len(rates), len(self.t))
        self.assertIsNotNone(rates[0])
        self.assertIsNotNone(rates[-1])
        for t in (4, 6, 8, 10, 14, 16):
            self.assertAlmostEqual(rates[40*t], 60+1.8*t, delta=1)
        self.assertGreater(rates[8*40] - rates[6*40], 2)
        self.assertAlmostEqual(rates[10*40-1], rates[10*40], delta=.2)

    def test_continuous_disagreement_and_frame_clock(self):
        time = self.t.copy()
        time[1::2] += .002
        trace = prepare_heart(self.samples(1.65), time, self.sub, False)
        data = trace.timeline()
        self.assertEqual(len(data["phase_bpm"]), len(time))
        self.assertEqual(len(data["envelope_bpm"]), len(time))
        for i in (0, len(time)//2, -1):
            self.assertGreater(abs(data["phase_bpm"][i] - data["envelope_bpm"][i]), 6)
            self.assertIsNone(data["bpm"][i])
        self.assertEqual(len(data["breathing_motion"]), len(data["phase"]))

    def test_unusable_recordings_have_explicit_reasons(self):
        iq=self.samples(1.2)
        broken=self.t.copy()
        broken[100:]+=1
        for time, raw, flagged, reason in [
            (self.t[:50],iq[:50],False,"too_short"),
            (self.t*1.25,iq,False,"low_frame_rate"),
            (self.t[::-1],iq,False,"invalid_timing"),
            (broken,iq,False,"frame_gap"),
            (self.t,iq,True,"quality_flags"),
            (self.t,np.ones_like(iq),False,"weak_signal"),
        ]:
            with self.subTest(reason=reason):
                self.assertEqual(prepare_heart(raw,time,self.sub,flagged),reason)
