import { usePlotSize } from "./PlotAxes";
import { examples } from "./study-results.json";
import { EcgComparisonPlot, EcgResultRows, MethodRows } from "./StudyResults";

function CandidateDifferencePlot() {
  const { ref, width } = usePlotSize();
  const limit = 6;
  const left = 12;
  const right = width - 12;
  const x = (difference: number) =>
    left + (difference / (2 * limit)) * (right - left);
  const boundary = x(limit);

  return (
    <svg
      ref={ref}
      className="chart difference-plot"
      viewBox={`0 0 ${width} 163`}
      role="img"
      aria-label="Absolute differences for the two Sample #1 frames, plotted against the 6 bpm agreement limit."
    >
      <text x={left} y="17" className="axis-label">
        Absolute difference (bpm)
      </text>

      <g textAnchor="middle">
        <text x={x(3)} y="48" className="outcome em accent-text">
          Report mean
        </text>
        <text x={x(9)} y="48" className="outcome em">
          Withhold estimate
        </text>
      </g>
      <path d={`M${left} 63V57H${boundary - 2}`} className="measure" />
      <path d={`M${boundary + 2} 57H${right}m-4 -3 4 3-4 3`} className="rule" />
      <path d={`M${boundary} 53V60M${boundary} 77V88`} className="rule" />
      <line x1={left} x2={right} y1="81" y2="81" className="axis" />
      {[0, 3, 6, 9, 12].map((tick) => (
        <g key={tick}>
          <line x1={x(tick)} x2={x(tick)} y1="77" y2="85" className="axis" />
          <text
            x={x(tick)}
            y="73"
            textAnchor="middle"
            className={tick === limit ? "tick em" : "tick"}
          >
            {tick}
          </text>
        </g>
      ))}
      {examples[1].map(({ time, a, b, result }) => {
        const difference = Math.abs(a - b);
        const point = x(difference);
        const reported = result !== null;
        const labelX = Math.max(left + 34, Math.min(right - 34, point));
        return (
          <g key={time} textAnchor="middle">
            <path
              d={`M${point} 86V99L${labelX} 111V117`}
              className={reported ? "measure" : "rule"}
            />
            <circle
              cx={point}
              cy="81"
              r="4"
              fill={reported ? "var(--blue)" : "var(--paper)"}
              stroke={reported ? "var(--blue)" : "var(--ink)"}
              strokeWidth="1.6"
            />
            <text
              x={labelX}
              y="135"
              className={reported ? "label em accent-text" : "label em"}
            >
              {difference.toFixed(2)} bpm
            </text>
            <text x={labelX} y="152" className="note">
              at {time.toFixed(2)} s
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function CandidateFigure() {
  return (
    <figure className="plate" lang="en">
      <div className="sheets plate-paper method">
        <div className="sheet">
          <div className="panel-head">
            <h3 className="panel-title">Heart-rate decision rule</h3>
            <span className="sample-meta">Sample #1</span>
          </div>
          <CandidateDifferencePlot />
          <p className="decision-note">
            Report the mean if the difference is 6 bpm or less. Both candidates
            are required.
          </p>
        </div>
        {Object.entries(examples).map(([sample, frames]) => (
          <div className="sheet" key={sample}>
            <div className="panel-head">
              <h3 className="panel-title">Sample #{sample} results</h3>
              <span className="sample-meta">Rates in bpm</span>
            </div>
            <table
              aria-label={`Sample #${sample} frames with candidate differences within and beyond 6 bpm.`}
            >
              <thead>
                <tr>
                  <th scope="col">Time (s)</th>
                  <th
                    className="num"
                    scope="col"
                    aria-label="Phase-derived candidate A (bpm)"
                  >
                    Phase <i>A</i>
                  </th>
                  <th
                    className="num"
                    scope="col"
                    aria-label="Amplitude-envelope candidate B (bpm)"
                  >
                    Envelope <i>B</i>
                  </th>
                  <th
                    className="num"
                    scope="col"
                    aria-label="Absolute difference (bpm)"
                  >
                    |<i>A</i> − <i>B</i>|
                  </th>
                  <th className="num" scope="col">
                    Output
                  </th>
                </tr>
              </thead>
              <MethodRows frames={frames} />
            </table>
          </div>
        ))}
      </div>
    </figure>
  );
}

export function EcgComparisonFigure() {
  return (
    <figure className="plate" lang="en">
      <div className="sheets plate-paper comparison">
        <div className="sheet">
          <h3 className="panel-title">Heart rate by window</h3>
          <EcgComparisonPlot />
        </div>
        <div className="sheet">
          <div className="panel-head">
            <h3 className="panel-title">Error in reported windows</h3>
            <time className="sample-meta" dateTime="2026-11-19">
              Nov 19, 2026
            </time>
          </div>
          <table aria-label="Number of reported windows and mean absolute error by condition.">
            <thead>
              <tr>
                <th scope="col">Condition</th>
                <th className="num" scope="col">
                  Reported
                </th>
                <th
                  className="num"
                  scope="col"
                  aria-label="Mean absolute error (bpm)"
                >
                  MAE
                </th>
              </tr>
            </thead>
            <EcgResultRows />
          </table>
        </div>
      </div>
    </figure>
  );
}
