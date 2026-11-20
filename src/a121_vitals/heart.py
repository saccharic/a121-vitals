"""Offline two-cue heart-rate inference from a single A121 subsweep."""

from __future__ import annotations

from dataclasses import dataclass
import math

import numpy as np
from scipy import signal


WINDOW_S = 10
AGREEMENT_BPM = 6
HEART_HZ = (0.8, 2.5)
CARRIER_HZ = (4, 16)


def band(values, limits, rate):
    sos = signal.butter(3, limits, fs=rate, btype="bandpass", output="sos")
    return signal.sosfiltfilt(sos, values, axis=0)


def timing_issue(time, intervals, dt, flagged):
    if len(time) < 2:
        return "too_short"
    if not np.all(np.isfinite(time)) or np.any(intervals <= 0):
        return "invalid_timing"
    if time[-1] + dt < WINDOW_S / 2 - 1e-8:
        return "too_short"
    if 1 / dt <= 2 * CARRIER_HZ[1] + 1e-8:
        return "low_frame_rate"
    if flagged:
        return "quality_flags"
    if np.any(intervals > 1.5 * dt):
        return "frame_gap"
    return None


def spectrum(values, rate):
    # Cap extra zero padding on high-rate streams without truncating the window.
    nfft = max(len(values), min(262144, max(2048, 16 * len(values))))
    freq, power = signal.periodogram(
        values, fs=rate, window="hann", detrend="linear", nfft=nfft, axis=0
    )
    keep = (freq >= HEART_HZ[0]) & (freq <= HEART_HZ[1])
    bpm = freq[keep] * 60
    power = power[keep]
    maxima = np.max(power, axis=0)
    normalized = np.divide(power, maxima, out=np.zeros_like(power), where=maxima > 0)
    varying = np.ptp(values, axis=0) > 1e-9
    peaks = [
        float(bpm[index]) if valid else None
        for index, valid in zip(np.argmax(power, axis=0), varying)
    ]
    return bpm, normalized, peaks


def rolling_rates(phase, envelope, frame_times, rate):
    """Center a tapered Fourier estimate on each time sample, including both edges."""
    # Both cues were already band-limited to 2.5 Hz. Limit the work at higher
    # sensor rates, then map the estimates back to the recorded frame clock.
    stride = max(1, math.ceil(rate / 64))
    work_rate = rate / stride
    cues = np.column_stack((phase[::stride], envelope[::stride]))
    radius = round(WINDOW_S / 2 * work_rate)
    weights = np.hanning(2 * radius + 1)
    # Zero outside the recording contributes no observations to the local spectrum.
    padded = np.pad(cues, ((radius, radius), (0, 0)))
    moving = np.lib.stride_tricks.sliding_window_view(padded, len(weights), axis=0)
    frequencies = np.linspace(*HEART_HZ, 205)  # 0.5 bpm spacing
    fourier = signal.ZoomFFT(len(weights), HEART_HZ, m=len(frequencies), fs=work_rate, endpoint=True)
    peaks = np.empty((len(cues), 2))
    for start in range(0, len(cues), 128):
        block = moving[start:start + 128] * weights
        power = np.abs(fourier(block, axis=-1)) ** 2
        index = np.argmax(power, axis=-1, keepdims=True)
        peak = np.take_along_axis(power, index, axis=-1)
        left = np.take_along_axis(power, np.maximum(index - 1, 0), axis=-1)
        right = np.take_along_axis(power, np.minimum(index + 1, len(frequencies) - 1), axis=-1)
        curvature = 2 * (2 * peak - left - right)
        interior = (index > 0) & (index < len(frequencies) - 1) & (curvature > 0)
        shift = np.divide(right - left, curvature, out=np.zeros_like(peak), where=interior)
        fitted = 60 * (frequencies[index] + shift * (frequencies[1] - frequencies[0]))
        peaks[start:start + len(block)] = np.where(peak > (weights.sum() * 1e-9) ** 2,
                                                    fitted, np.nan)[:, :, 0]

    # Choose an actual analyzed time. Never interpolate over a withheld reading.
    nearest = np.rint(frame_times * work_rate).astype(int).clip(0, len(peaks) - 1)
    candidates = peaks[nearest]
    agree = np.abs(candidates[:, 0] - candidates[:, 1]) <= AGREEMENT_BPM
    return np.column_stack((candidates, np.where(agree, candidates.mean(axis=1), np.nan)))


def nullable_list(series):
    return np.where(np.isfinite(series), series.astype(object), None).tolist()


@dataclass
class HeartTrace:
    rate: float
    end: float
    center: int
    neighbors: list[int]
    profile: np.ndarray
    time: np.ndarray
    raw_phase: np.ndarray
    phase: np.ndarray
    carrier: np.ndarray
    envelope: np.ndarray
    rates: np.ndarray
    breathing_motion: np.ndarray

    def timeline(self) -> dict:
        # The two waveforms and the low-frequency chest motion are display-only.
        # The per-frame rates are always returned at the recorded frame cadence.
        stride = max(1, math.ceil(self.rate / 32))
        return {
            "reason": None, "center": self.center, "neighbors": self.neighbors,
            "profile": self.profile.tolist(), "tolerance_bpm": AGREEMENT_BPM,
            "phase_bpm": nullable_list(self.rates[:, 0]),
            "envelope_bpm": nullable_list(self.rates[:, 1]),
            "bpm": nullable_list(self.rates[:, 2]),
            "wave_dt_s": stride / self.rate, "phase": self.phase[::stride].tolist(),
            "envelope": self.envelope[::stride].tolist(),
            "breathing_motion": self.breathing_motion[::stride].tolist(),
        }

    def window(self, start: int) -> dict:
        if start + WINDOW_S > self.end + 1e-8:
            return {"reason": "partial_window"}
        left, right = self.time.searchsorted([start, start + WINDOW_S])
        window = slice(left, right)
        candidates = np.column_stack((self.phase[window], self.envelope[window]))
        frequencies, power, (phase_bpm, envelope_bpm) = spectrum(candidates, self.rate)
        difference = reported = None
        state = "weak_signal"
        if phase_bpm is not None and envelope_bpm is not None:
            difference = abs(phase_bpm - envelope_bpm)
            state = "disagreement"
            if difference <= AGREEMENT_BPM:
                state = "accepted"
                reported = (phase_bpm + envelope_bpm) / 2

        # Bound plotting payloads separately from the full-resolution inference.
        # Peak bins are retained even when a very dense spectrum needs decimation.
        spectral_stride = max(1, math.ceil(len(frequencies) / 600))
        indices = np.unique(np.r_[np.arange(0, len(frequencies), spectral_stride),
                                  np.argmax(power, axis=0), len(frequencies) - 1])
        view = slice(left, right, max(1, math.ceil((right - left) / 1600)))
        return {
            "reason": None, "state": state, "start_s": start, "window_s": WINDOW_S,
            "tolerance_bpm": AGREEMENT_BPM, "sample_rate_hz": self.rate,
            "center": self.center, "neighbors": self.neighbors, "profile": self.profile.tolist(),
            "phase_bpm": phase_bpm, "envelope_bpm": envelope_bpm,
            "difference_bpm": difference, "bpm": reported,
            "time_s": self.time[view].tolist(), "raw_phase": self.raw_phase[view].tolist(),
            "phase": self.phase[view].tolist(), "carrier": self.carrier[view].tolist(),
            "envelope": self.envelope[view].tolist(), "frequency_bpm": frequencies[indices].tolist(),
            "phase_power": power[indices, 0].tolist(), "envelope_power": power[indices, 1].tolist(),
        }


def prepare_heart(iq, time, sub, flagged) -> HeartTrace | str:
    """iq is the complex, sweep-averaged signal (frames × local distance bins)."""
    intervals = np.diff(time)
    dt = float(np.median(intervals)) if len(intervals) else 0.0
    reason = timing_issue(time, intervals, dt, flagged)
    if reason:
        return reason
    if not sub.enable_tx or sub.enable_loopback:
        return "unsupported_subsweep"
    rate = 1 / dt
    profile = np.median(np.abs(iq), axis=0)
    center = int(np.argmax(profile))
    neighbors = np.arange(max(0, center - 2), min(iq.shape[1], center + 3))
    grid = np.arange(0, time[-1] + dt * 1e-8, dt)
    raw = np.interp(grid, time, np.unwrap(np.angle(iq[:, center])))
    phase = band(raw, HEART_HZ, rate)
    amplitudes = np.column_stack([np.interp(grid, time, np.abs(iq[:, i])) for i in neighbors])
    carrier = band(np.log1p(amplitudes), CARRIER_HZ, rate)
    pulses = band(abs(signal.hilbert(carrier, axis=0)), HEART_HZ, rate)
    scales = pulses.std(axis=0)
    usable = (scales > 1e-12) & (np.ptp(amplitudes, axis=0) > 1e-9)
    if np.ptp(raw) <= 1e-9 or not np.any(usable):
        return "weak_signal"
    envelope = (pulses[:, usable] / scales[usable]).mean(axis=1)
    return HeartTrace(
        rate=rate, end=float(time[-1] + dt), center=center, neighbors=neighbors[usable].tolist(),
        profile=profile, time=grid, raw_phase=raw, phase=phase,
        carrier=carrier[:, center - neighbors[0]].copy(), envelope=envelope,
        rates=rolling_rates(phase, envelope, time, rate),
        breathing_motion=band(raw, (0.08, 0.5), rate),
    )
