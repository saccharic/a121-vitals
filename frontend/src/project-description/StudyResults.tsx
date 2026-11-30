import { chartLayout, PlotAxes, usePlotSize } from "./PlotAxes";
import { groups } from "./study-results.json";

type CandidateFrame = {
  time: number;
  a: number;
  b: number;
  result: number | null;
};

const comparisons = groups.map(({ name, pairs }, index) => ({
  name,
  intervals: pairs.length,
  color: index === 0 ? "var(--blue)" : "var(--orange)",
  fill: index === 0 ? "var(--paper)" : "var(--orange)",
  reported: pairs.flatMap(([ecg, radar]) =>
    ecg !== null && radar !== null ? [{ ecg, radar }] : [],
  ),
}));

export function MethodRows({ frames }: { frames: CandidateFrame[] }) {
  return (
    <tbody>
      {frames.map(({ time, a, b, result }) => (
        <tr key={time}>
          <th scope="row">{time.toFixed(2)}</th>
          <td className="num">{a.toFixed(2)}</td>
          <td className="num">{b.toFixed(2)}</td>
          <td className="num">{Math.abs(a - b).toFixed(2)}</td>
          <td className="num">
            {result === null ? "Withheld" : `${result.toFixed(2)} bpm`}
          </td>
        </tr>
      ))}
    </tbody>
  );
}

export function EcgResultRows() {
  return (
    <tbody>
      {comparisons.map(({ name, reported, intervals }) => {
        const error =
          reported.reduce(
            (sum, { ecg, radar }) => sum + Math.abs(ecg - radar),
            0,
          ) / reported.length;
        return (
          <tr key={name}>
            <th scope="row">{name}</th>
            <td className="num">
              {reported.length} / {intervals}
            </td>
            <td className="num">{error.toFixed(2)} bpm</td>
          </tr>
        );
      })}
    </tbody>
  );
}

export function EcgComparisonPlot() {
  const { ref, width, height } = usePlotSize();
  const span = Math.min(height - 67, width - 76);
  const left = Math.round((width - span) / 2);
  const chart = chartLayout(width, height, [68, 88], [68, 88], {
    left,
    right: width - left - span,
    top: height - 37 - span,
  });
  const { x, y } = chart;

  return (
    <>
      <svg
        ref={ref}
        className="chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Heart rates from Apple Watch ECG and radar in 10-second windows"
      >
        <PlotAxes
          chart={chart}
          xTicks={[70, 75, 80, 85]}
          yTicks={[70, 75, 80, 85]}
          xLabel="ECG (bpm)"
          yLabel="Radar (bpm)"
        />
        <line
          x1={x(68)}
          y1={y(68)}
          x2={x(88)}
          y2={y(88)}
          className="rule dash"
        />
        {comparisons.map(({ name, reported, color, fill }) => (
          <g key={name} stroke={color} fill={fill} strokeWidth="1.55">
            {reported.map(({ ecg, radar }) => (
              <circle key={ecg} cx={x(ecg)} cy={y(radar)} r="4" />
            ))}
          </g>
        ))}
      </svg>
      <div className="keys comparison-legend">
        {comparisons.map(({ name, color, fill }) => (
          <span key={name}>
            <svg width="12" height="12" aria-hidden="true">
              <circle
                cx="6"
                cy="6"
                r="3.5"
                stroke={color}
                fill={fill}
                strokeWidth="1.55"
              />
            </svg>
            {name}
          </span>
        ))}
        <span>
          <svg width="12" height="12" aria-hidden="true">
            <path d="M0 6H12" className="rule dash" />
          </svg>
          Line of equality
        </span>
      </div>
    </>
  );
}
