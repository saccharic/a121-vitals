"""Precompute display signals and replay compatible recordings through Acconeer's processor."""

from __future__ import annotations

from copy import copy
from dataclasses import dataclass, field
from importlib.metadata import version
import math
from typing import Any, Literal

from acconeer.exptool import a121
from acconeer.exptool.a121.algo import breathing
import numpy as np

from .heart import HeartTrace

FLAGS = ("data_saturated", "frame_delayed", "calibration_needed")
EXPLORATION_TOOL_VERSION = version("acconeer-exptool")
BreathingSettings = breathing.RefAppConfig | Literal["invalid_settings"]


@dataclass
class SignalAnalysis:
    elapsed: np.ndarray
    phase: np.ndarray
    amplitude: np.ndarray
    mean_amplitude: np.ndarray
    breathing: dict[str, Any]
    max_amplitude: float
    heart: list[HeartTrace | str] = field(default_factory=list)


def load_breathing_settings(record: a121.H5Record) -> tuple[int | None, BreathingSettings] | None:
    try:
        settings = record.get_algo_group("breathing")
    except KeyError:
        return None
    except (AttributeError, TypeError, ValueError, OSError):
        return None, "invalid_settings"

    sensor_id = None
    try:
        sensor_id = int(settings["ref_app_sensor_id"][()])
        return sensor_id, breathing.RefAppConfig.from_json(settings["ref_app_config"].asstr()[()])
    except (AttributeError, KeyError, TypeError, ValueError, OSError, OverflowError):
        return sensor_id, "invalid_settings"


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
    analysis = SignalAnalysis(times - times[0] if count else times, phase, amplitude, mean_amplitude, {},
                              float(amplitude.max(initial=0)))
    return analysis, coherent_iq


def estimate_breathing(
    results: a121.StackedResults,
    sensor: a121.SensorConfig,
    metadata: a121.Metadata,
    elapsed: np.ndarray,
    settings: BreathingSettings | None,
) -> dict[str, Any]:
    def unavailable(reason: str) -> dict[str, Any]:
        return {"reason": reason, "rates": [], "states": [], "window_s": None,
                "settings_source": None, "quality_warnings": []}

    if isinstance(settings, str):
        return unavailable(settings)
    if len(sensor.subsweeps) != 1:
        return unavailable("unsupported_settings")

    intervals = np.diff(elapsed)
    rate = sensor.frame_rate
    settings_source = "recording"
    if settings is None:
        settings_source = "default"
        subsweep = sensor.subsweeps[0]
        if not subsweep.enable_tx or subsweep.enable_loopback:
            return unavailable("unsupported_settings")
        if rate is None:
            if not len(intervals):
                return unavailable("too_short")
            if not np.all(np.isfinite(intervals)) or np.any(intervals <= 0):
                return unavailable("invalid_timing")
            rate = 1 / float(np.median(intervals))
            if not math.isfinite(rate):
                return unavailable("invalid_timing")
            # The processor needs a fixed rate. Preserve the recorded sensor configuration.
            sensor = copy(sensor)
            sensor.frame_rate = rate
        settings = breathing.RefAppConfig(frame_rate=rate, sweeps_per_frame=sensor.sweeps_per_frame)

    config = settings.breathing_config
    if config is None or settings.presence_config is None:
        return unavailable("invalid_settings")
    try:
        duration = config.time_series_length_s
        supported = (
            rate is not None
            and rate == settings.frame_rate
            and sensor.sweeps_per_frame == settings.sweeps_per_frame
            and 0 < config.lowest_breathing_rate < config.highest_breathing_rate < rate * 30
            and 1 <= duration * rate * sensor.num_points <= 1_000_000
            and 0 < settings.distance_determination_duration <= 120
        )
    except (TypeError, ValueError, OverflowError):
        return unavailable("invalid_settings")
    if not supported or rate is None:
        return unavailable("unsupported_settings")

    quality_warnings = []
    if not np.all(np.isfinite(intervals)) or np.any(intervals <= 0):
        quality_warnings.append("invalid_timing")
    if np.any(intervals > 1.5 / rate) or np.any((0 < intervals) & (intervals < 0.5 / rate)):
        quality_warnings.append("irregular_intervals")
    quality_warnings.extend(flag for flag in FLAGS if np.any(getattr(results, flag)))

    processor_config = breathing.ProcessorConfig()
    processor_config.num_distances_to_analyze = settings.num_distances_to_analyze
    processor_config.distance_determination_duration = settings.distance_determination_duration
    processor_config.use_presence_processor = settings.use_presence_processor
    processor_config.breathing_config = config
    processor_config.presence_config = settings.presence_config
    states_by_name = {
        "NO_PRESENCE_DETECTED": "no_presence",
        "INTRA_PRESENCE_DETECTED": "motion",
        "DETERMINE_DISTANCE_ESTIMATE": "finding_distance",
    }
    rates: list[float | None] = []
    states: list[str] = []
    try:
        processor = breathing.Processor(
            sensor_config=sensor, processor_config=processor_config, metadata=metadata
        )
        # Exptool feeds every recorded frame to one processor and uses its output directly.
        for index in range(len(results)):
            output = processor.process(results[index])
            measured = output.breathing_result
            value = measured.breathing_rate if measured is not None else None
            valid = value is not None and math.isfinite(value)
            rates.append(float(value) if valid else None)
            states.append("estimated" if valid else states_by_name.get(output.app_state.name, "warming_up"))
    except AttributeError:
        return unavailable("invalid_settings")
    except (a121.ValidationError, AssertionError, IndexError, TypeError, ValueError,
            ZeroDivisionError, OverflowError):
        return unavailable("unsupported_settings")
    return {"reason": None, "rates": rates, "states": states, "window_s": duration,
            "settings_source": settings_source, "quality_warnings": quality_warnings}
