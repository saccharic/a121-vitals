import type { Window } from "../api";
import SignalPlot, { type Trace } from "./SignalPlot";
import {
  type Metric,
  amplitudeAxis,
  colors,
  iqDomain,
  metricLabels,
  metrics,
  phaseDomain,
  phaseTicks,
} from "./signalMetrics";

export default function DistanceProfiles({
  distances,
  window,
  row,
  selectedDistance,
  maxAmplitude,
  onSelect,
}: {
  distances: number[];
  window?: Window;
  row: number;
  selectedDistance: number;
  maxAmplitude: number;
  onSelect: (distance: number) => void;
}) {
  const distanceDomain: [number, number] = [
    distances[0],
    distances[distances.length - 1],
  ];
  const distanceAxis: [number, number] = [
    Math.floor(distanceDomain[0] * 10) / 10,
    Math.ceil(distanceDomain[1] * 10) / 10,
  ];
  const profileAmplitudeAxis = amplitudeAxis(maxAmplitude);
  const profileTraces: Record<Metric, Trace[]> = window
    ? {
        iq: [
          { color: colors.i, values: window.i[row] },
          { color: colors.q, values: window.q[row] },
        ],
        phase: [
          { color: colors.phase, values: window.phase[row], mode: "markers" },
        ],
        amplitude: [
          { color: colors.amplitude, values: window.mean_amplitude[row] },
        ],
      }
    : { iq: [], phase: [], amplitude: [] };
  const axisRanges: Record<Metric, [number, number]> = {
    iq: iqDomain(maxAmplitude),
    phase: phaseDomain,
    amplitude: profileAmplitudeAxis.domain,
  };
  return (
    <div className="profiles">
      {metrics.map((type) => (
        <div className="plot-card" key={type}>
          <div className="plot-title">
            <h4>{type === "iq" ? "Sparse IQ" : metricLabels[type]}</h4>
          </div>
          <SignalPlot
            label={`거리별 ${metricLabels[type]}`}
            x={distances}
            traces={profileTraces[type]}
            xDomain={distanceAxis}
            yDomain={axisRanges[type]}
            yTicks={
              type === "phase"
                ? phaseTicks
                : type === "amplitude"
                  ? profileAmplitudeAxis.ticks
                  : undefined
            }
            distanceAxis
            cursor={selectedDistance}
            onSelect={onSelect}
          />
          <div className="plot-footer">
            {type === "iq" && (
              <span className="legend">
                <i style={{ background: colors.i }} /> I{" "}
                <i style={{ background: colors.q }} /> Q
              </span>
            )}
            <span>거리 (m)</span>
          </div>
        </div>
      ))}
    </div>
  );
}
