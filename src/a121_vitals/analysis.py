"""Precompute display signals for recording playback."""

from __future__ import annotations

from dataclasses import dataclass, field
import math
from typing import Any

from acconeer.exptool import a121
import numpy as np

from .heart import HeartTrace

FLAGS = ("data_saturated", "frame_delayed", "calibration_needed")


@dataclass
class SignalAnalysis:
    elapsed: np.ndarray
    phase: np.ndarray
    amplitude: np.ndarray
    mean_amplitude: np.ndarray
    max_amplitude: float
    breathing: dict[str, Any] = field(default_factory=dict)
    heart: list[HeartTrace | str] = field(default_factory=list)


def prepare_signals(results: a121.StackedResults, shape: tuple[int, ...]) -> tuple[SignalAnalysis, np.ndarray]:
    count = len(results)
    phase = np.empty((count, *shape), dtype=np.float32)
    amplitude = np.empty_like(phase)
    mean_amplitude = np.empty((count, shape[1]), dtype=np.float32)
    coherent_iq = np.empty((count, shape[1]), dtype=np.complex128)
    block = max(1, 65536 // math.prod(shape))
    for start in range(0, count, block):
        stop = min(start + block, count)
        iq = np.stack([results[index].frame for index in range(start, stop)])
        coherent_iq[start:stop] = iq.mean(axis=1)
        np.arctan2(iq.imag, iq.real, out=phase[start:stop])
        np.hypot(iq.real, iq.imag, out=amplitude[start:stop])
        mean_amplitude[start:stop] = amplitude[start:stop].mean(axis=1)
    times = results.tick_time
    analysis = SignalAnalysis(
        elapsed=times - times[0] if count else times,
        phase=phase,
        amplitude=amplitude,
        mean_amplitude=mean_amplitude,
        max_amplitude=float(amplitude.max(initial=0)),
    )
    return analysis, coherent_iq
