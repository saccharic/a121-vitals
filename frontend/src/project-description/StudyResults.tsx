import { chartLayout, PlotAxes, usePlotSize } from "./PlotAxes";
import { followUpWindows, groups } from "./study-results.json";

type CandidateFrame = {
  time: number;
  a: number;
  b: number;
  result: number | null;
};

const [breathHold, normalBreathing] = [
  { ...groups.breathHold, color: "var(--blue)", fill: "var(--paper)" },
  {
    ...groups.normalBreathing,
    pairs: [
      ...groups.normalBreathing.pairs,
      ...followUpWindows.map(({ ecg, result }) => [ecg, result]),
    ],
    color: "var(--orange)",
    fill: "var(--orange)",
  },
].map(({ pairs, ...group }) => {
  const reported = pairs.flatMap(([ecg, radar]) =>
    ecg !== null && radar !== null ? [{ ecg, radar }] : [],
  );
  const totalError = reported.reduce(
    (sum, { ecg, radar }) => sum + Math.abs(ecg - radar),
    0,
  );
  return {
    ...group,
    intervals: pairs.length,
    reported,
    meanError: reported.length
      ? (totalError / reported.length).toFixed(2)
      : null,
  };
});

const comparisons = [breathHold, normalBreathing];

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
      {comparisons.map(({ name, reported, intervals, meanError }) => (
        <tr key={name}>
          <th scope="row">{name}</th>
          <td className="num">
            {reported.length} / {intervals}
          </td>
          <td className="num">
            {meanError === null ? "—" : `${meanError} bpm`}
          </td>
        </tr>
      ))}
    </tbody>
  );
}

export function EcgComparisonSummary() {
  return (
    <p>
      위 그래프에서 점 하나는 같은 10초 구간에서 얻은 레이더와 심전도의 심박수
      한 쌍을 나타냅니다. 점이 대각선에 가까울수록 두 값이 잘 일치함을
      의미합니다. 호흡을 참았을 때는 {breathHold.intervals}개 구간 중{" "}
      {breathHold.reported.length}
      개, 자연스럽게 호흡했을 때는 {normalBreathing.intervals}개 구간 중{" "}
      {normalBreathing.reported.length}개에서 심박수가 추정되었습니다. 추정된
      구간의 평균 절대 오차는 각각 {breathHold.meanError} bpm과{" "}
      {normalBreathing.meanError} bpm이었습니다.
    </p>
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
        aria-label="Heart rates from Apple Watch ECG and radar in 10-second windows with a radar estimate"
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
              <circle key={`${ecg}-${radar}`} cx={x(ecg)} cy={y(radar)} r="4">
                <title>{`${name} · ECG ${ecg.toFixed(2)} bpm · Radar ${radar.toFixed(2)} bpm`}</title>
              </circle>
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
