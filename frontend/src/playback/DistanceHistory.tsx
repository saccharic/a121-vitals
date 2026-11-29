import { useMemo } from "react";
import type { Window } from "../api";
import SignalPlot, { type Trace } from "./SignalPlot";
import {
  type Metric,
  amplitudeAxis,
  colors,
  formatNumber,
  iqDomain,
  metricLabels,
  metrics,
  phaseDomain,
  phaseTicks,
} from "./signalMetrics";

export default function DistanceHistory({
  overview,
  times,
  sourceAxis,
  timelineEnd,
  now,
  seek,
  point,
  setPoint,
  metric,
  setMetric,
  maxAmplitude,
}: {
  overview: Window;
  times: number[];
  sourceAxis: string;
  timelineEnd: number;
  now: number;
  seek: (time: number) => void;
  point: number;
  setPoint: (index: number) => void;
  metric: Metric;
  setMetric: (metric: Metric) => void;
  maxAmplitude: number;
}) {
  const distances = overview.distance_m;
  const overviewTraces = useMemo<Trace[]>(() => {
    if (metric === "iq")
      return [
        { color: colors.i, values: overview.i.map((frame) => frame[point]) },
        { color: colors.q, values: overview.q.map((frame) => frame[point]) },
      ];
    return [
      {
        color: colors[metric],
        values: (metric === "amplitude"
          ? overview.mean_amplitude
          : overview.phase
        ).map((frame) => frame[point]),
        mode: metric === "phase" ? "markers" : "line",
      },
    ];
  }, [overview, metric, point]);

  const timeAmplitudeAxis = useMemo(() => {
    const peak = overview.mean_amplitude.reduce(
      (max, frame) => Math.max(max, frame[point]),
      0,
    );
    return amplitudeAxis(peak);
  }, [overview, point]);

  return (
    <div className="plot-card focus-plot">
      <div className="plot-title">
        <div>
          <h4>선택 거리의 시계열</h4>
          <input
            className="distance-control"
            type="range"
            aria-label="거리 지점"
            aria-valuetext={`${formatNumber(distances[point], 3)} m`}
            min={0}
            max={distances.length - 1}
            value={point}
            disabled={distances.length < 2}
            onChange={(event) => setPoint(Number(event.target.value))}
          />
        </div>
        <div className="metric-switch" role="group" aria-label="시계열 항목">
          {metrics.map((type) => (
            <button
              key={type}
              aria-pressed={metric === type}
              onClick={() => setMetric(type)}
            >
              {metricLabels[type]}
            </button>
          ))}
        </div>
      </div>
      <SignalPlot
        label="선택 거리의 시간 변화"
        height={266}
        x={times}
        traces={overviewTraces}
        xDomain={[0, timelineEnd]}
        yDomain={
          metric === "amplitude"
            ? timeAmplitudeAxis.domain
            : metric === "phase"
              ? phaseDomain
              : iqDomain(maxAmplitude)
        }
        yTicks={
          metric === "phase"
            ? phaseTicks
            : metric === "amplitude"
              ? timeAmplitudeAxis.ticks
              : undefined
        }
        cursor={now}
        onSelect={seek}
      />
      <div className="plot-footer">
        <span>{sourceAxis}</span>
      </div>
    </div>
  );
}
